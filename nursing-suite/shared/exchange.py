import json
import os
from datetime import date
from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import UUID, uuid4


SCHEMA = json.loads((Path(__file__).resolve().parents[1] / "schemas/foundation-records-v1.json").read_text(encoding="utf-8"))
SCHEMA_ID = SCHEMA["properties"]["schema"]["const"]
VERSION = SCHEMA["properties"]["version"]["const"]


def validate(rows):
    if not isinstance(rows, list):
        raise ValueError("Records must be an array.")
    seen = set()
    for row in rows:
        if not isinstance(row, dict) or row.keys() != {"id", "date"}:
            raise ValueError("Each record requires exactly an ID and date.")
        record_id, value = row["id"], row["date"]
        try:
            if not isinstance(record_id, str) or str(UUID(record_id)) != record_id:
                raise ValueError
            if not isinstance(value, str) or date.fromisoformat(value).isoformat() != value:
                raise ValueError
        except ValueError:
            raise ValueError("Use a canonical UUID and an ISO calendar date.") from None
        if record_id in seen:
            raise ValueError("Duplicate record ID.")
        seen.add(record_id)
    return rows


def read(path):
    payload = json.loads(path.read_text(encoding="utf-8"))
    if (
        not isinstance(payload, dict)
        or payload.keys() != {"schema", "version", "records"}
        or payload["schema"] != SCHEMA_ID
        or type(payload["version"]) is not int
        or payload["version"] != VERSION
    ):
        raise ValueError("Unsupported exchange schema or version.")
    return validate(payload["records"])


def write(path, rows):
    payload = {"schema": SCHEMA_ID, "version": VERSION, "records": validate(rows)}
    with NamedTemporaryFile(dir=path.parent, delete=False, mode="w", encoding="utf-8") as stream:
        temporary = Path(stream.name)
        try:
            json.dump(payload, stream, indent=2)
            stream.write("\n")
            stream.close()
            os.replace(temporary, path)
        finally:
            stream.close()
            temporary.unlink(missing_ok=True)


def merge(existing, incoming):
    by_id = {row["id"]: row for row in validate(existing)}
    for row in validate(incoming):
        current = by_id.setdefault(row["id"], row)
        if current != row:
            raise ValueError("Conflict for an existing record ID.")
    return list(by_id.values())


def backup(source, directory):
    rows = read(source)
    directory.mkdir(parents=True, exist_ok=True)
    snapshot = directory / f"{source.stem}-{uuid4()}.json"
    write(snapshot, rows)
    return snapshot
