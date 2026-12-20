#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{path::PathBuf, process::Command, sync::Mutex};
type Reply = Result<String, &'static str>;
const CHROME: &str = "com.android.chrome";
const CLONE: &str = "999";
#[derive(PartialEq, Debug, Clone)]
struct Snapshot {
    adb: PathBuf,
    transport: String,
    present: bool,
}
type Session = Mutex<Option<Snapshot>>;

fn adb_path() -> Result<PathBuf, &'static str> {
    let sdk = ["ANDROID_HOME", "ANDROID_SDK_ROOT", "LOCALAPPDATA"]
        .into_iter()
        .filter_map(|key| {
            std::env::var_os(key).map(|base| {
                if key == "LOCALAPPDATA" {
                    PathBuf::from(base).join("Android/Sdk")
                } else {
                    base.into()
                }
            })
        })
        .map(|base| base.join("platform-tools"));
    let path = std::env::var_os("PATH").unwrap_or_default();
    sdk.chain(std::env::split_paths(&path))
        .filter(|dir| dir.is_absolute())
        .map(|dir| dir.join(if cfg!(windows) { "adb.exe" } else { "adb" }))
        .find(|p| p.is_file())
        .ok_or("adb")
}

fn run(path: &std::path::Path, args: &[&str]) -> Reply {
    let mut cmd = Command::new(path);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    let output = cmd.args(args).output().map_err(|_| "adb")?;
    if !output.status.success() {
        return Err("failed");
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_owned())
}

fn transport(list: &str) -> Reply {
    let mut lines = list.lines().filter(|l| !l.trim().is_empty());
    if lines.next() != Some("List of devices attached") {
        return Err("device");
    }
    let mut fields = lines.next().ok_or("device")?.split_whitespace();
    if lines.next().is_some() || fields.nth(1) != Some("device") {
        return Err("device");
    }
    fields
        .find_map(|f| f.strip_prefix("transport_id:"))
        .filter(|s| s.parse::<u64>().is_ok_and(|n| n > 0))
        .map(str::to_owned)
        .ok_or("device")
}

fn validate_users(users: &str) -> Result<(), &'static str> {
    let entries: Vec<_> = users
        .lines()
        .filter_map(|line| line.trim().strip_prefix("UserInfo{"))
        .collect();
    let matches: Vec<_> = entries
        .iter()
        .filter(|s| s.starts_with("999:") || s.contains(":XSpace:"))
        .collect();
    if matches.len() != 1
        || !matches[0].starts_with("999:XSpace:")
        || !entries.iter().any(|s| s.starts_with("0:"))
    {
        return Err("profile");
    }
    Ok(())
}

impl Snapshot {
    fn shell(&self, args: &[&str]) -> Reply {
        let mut all = vec!["-t", &self.transport[..], "shell"];
        all.extend_from_slice(args);
        run(&self.adb, &all)
    }
    fn status(&self) -> String {
        if self.present { "present" } else { "absent" }.into()
    }
    fn inspect() -> Result<Self, &'static str> {
        let adb = adb_path()?;
        let transport = transport(&run(&adb, &["devices", "-l"])?)?;
        let mut s = Self {
            adb,
            transport,
            present: false,
        };
        if !s
            .shell(&["getprop", "ro.product.manufacturer"])?
            .eq_ignore_ascii_case("xiaomi")
            || s.shell(&["am", "get-current-user"])? != "0"
        {
            return Err("profile");
        }
        validate_users(&s.shell(&["pm", "list", "users"])?)?;
        let primary = s.shell(&["pm", "list", "packages", "-e", "--user", "0", CHROME])?;
        if !primary.lines().any(|l| l == "package:com.android.chrome") {
            return Err("primary");
        }
        let packages = s.shell(&["pm", "list", "packages", "--user", CLONE])?;
        if packages.is_empty() || !packages.lines().all(|l| l.starts_with("package:")) {
            return Err("unknown");
        }
        s.present = packages.lines().any(|l| l == "package:com.android.chrome");
        Ok(s)
    }
}

#[tauri::command]
fn diagnose(state: tauri::State<Session>) -> Reply {
    let mut lock = state.lock().map_err(|_| "unknown")?;
    *lock = None;
    let s = Snapshot::inspect()?;
    let status = s.status();
    *lock = Some(s);
    Ok(status)
}

fn action(
    previous: &Snapshot,
    now: &Snapshot,
    restore: bool,
) -> Result<Vec<&'static str>, &'static str> {
    if previous != now || restore == now.present {
        return Err("changed");
    }
    Ok(if restore {
        vec![
            "cmd",
            "package",
            "install-existing",
            "--user",
            CLONE,
            CHROME,
        ]
    } else {
        vec!["pm", "uninstall", "-k", "--user", CLONE, CHROME]
    })
}

fn change(state: tauri::State<Session>, restore: bool) -> Reply {
    let mut lock = state.lock().map_err(|_| "unknown")?;
    let previous = lock.take().ok_or("changed")?;
    let now = Snapshot::inspect()?;
    let args = action(&previous, &now, restore)?;
    let response = now.shell(&args)?;
    if !restore && response != "Success" {
        return Err("failed");
    }
    let after = Snapshot::inspect()?;
    if after.transport != now.transport || after.adb != now.adb || after.present != restore {
        return Err("failed");
    }
    let status = after.status();
    *lock = Some(after);
    Ok(status)
}
#[tauri::command]
fn repair(state: tauri::State<Session>) -> Reply {
    change(state, false)
}
#[tauri::command]
fn restore(state: tauri::State<Session>) -> Reply {
    change(state, true)
}
fn main() {
    tauri::Builder::default()
        .manage(Session::default())
        .invoke_handler(tauri::generate_handler![diagnose, repair, restore])
        .run(tauri::generate_context!())
        .expect("Unable to start Dual Apps Fix");
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn single_authorized_transport() {
        for dev in [
            "",
            "demo unauthorized",
            "demo offline",
            "demo device",
            "a device transport_id:1\nb device transport_id:2",
        ] {
            assert!(transport(&format!("List of devices attached\n{dev}")).is_err());
        }
        assert_eq!(
            transport("List of devices attached\r\na device product:demo transport_id:6").unwrap(),
            "6"
        );
    }
    #[test]
    fn require_known_clone() {
        for users in [
            "UserInfo{0:XSpace:1}",
            "UserInfo{0:owner:1}\nUserInfo{999:work:1}",
            "UserInfo{0:owner:1}\nUserInfo{10:XSpace:1}",
            "UserInfo{999:XSpace:1}",
        ] {
            assert!(validate_users(users).is_err())
        }
        assert!(validate_users(
            "Users:\n UserInfo{0:owner:1} running\n UserInfo{999:XSpace:801010} running"
        )
        .is_ok())
    }
    #[test]
    fn commands_are_scoped() {
        let s = Snapshot {
            adb: "adb".into(),
            transport: "1".into(),
            present: true,
        };
        assert_eq!(
            action(&s, &s, false).unwrap(),
            [
                "pm",
                "uninstall",
                "-k",
                "--user",
                "999",
                "com.android.chrome"
            ]
        );
        assert!(action(&s, &s, true).is_err());
        let mut other = s.clone();
        other.transport = "2".into();
        assert!(action(&s, &other, false).is_err());
        other.present = false;
        assert_eq!(
            action(&other, &other, true).unwrap(),
            [
                "cmd",
                "package",
                "install-existing",
                "--user",
                "999",
                "com.android.chrome"
            ]
        );
        assert!(action(&other, &other, false).is_err());
    }
}
