"""Create a wrapper-compatible ZIP from the already installed Gradle distribution."""
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile
import os

project = Path(__file__).resolve().parents[1]
source = Path(os.environ["LOCALAPPDATA"]) / "Programs" / "Gradle" / "gradle-8.14.2"
archive = project / ".tooling" / "gradle-8.14.2-bin-v2.zip"
archive.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(archive, "w", ZIP_STORED, allowZip64=True) as output:
    output.writestr("gradle-8.14.2/", b"")
    for path in source.rglob("*"):
        relative = "gradle-8.14.2/" + path.relative_to(source).as_posix()
        if path.is_dir():
            output.writestr(relative.rstrip("/") + "/", b"")
        else:
            output.write(path, relative)
print(f"Created {archive} ({archive.stat().st_size} bytes)")
