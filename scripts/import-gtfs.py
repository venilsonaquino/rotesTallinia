"""Convert a Malta Public Transport GTFS ZIP into the static route catalog."""

import argparse
import csv
import io
import json
import re
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile


def rows(feed, name):
    with feed.open(name + ".txt") as member:
        yield from csv.DictReader(io.TextIOWrapper(member, encoding="utf-8-sig"))


def coordinates(row, prefix):
    lon, lat = float(row[prefix + "lon"]), float(row[prefix + "lat"])
    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        raise ValueError(f"Invalid coordinate in {row}")
    return [lon, lat]


def convert(feed):
    lines = {}
    routes = {}
    for row in rows(feed, "routes"):
        if not re.fullmatch(r"3|7\d\d|8\d\d", row["route_type"]):
            continue
        route_id = row["route_id"]
        number = row["route_short_name"].strip() or route_id
        routes[route_id] = lines.setdefault(
            number, {"id": number, "number": number, "journeys": []}
        )
    trips = {row["trip_id"]: row for row in rows(feed, "trips") if row["route_id"] in routes}
    trip_stops = defaultdict(list)
    for row in rows(feed, "stop_times"):
        if row["trip_id"] in trips:
            trip_stops[row["trip_id"]].append((int(row["stop_sequence"]), row["stop_id"]))
    stops = {
        row["stop_id"]: {
            "id": row["stop_id"],
            "name": row["stop_name"].strip() or row["stop_id"],
            "coordinates": coordinates(row, "stop_"),
        }
        for row in rows(feed, "stops") if row["stop_lat"] and row["stop_lon"]
    }
    shapes = defaultdict(list)
    for row in rows(feed, "shapes"):
        shapes[row["shape_id"]].append((int(row["shape_pt_sequence"]), coordinates(row, "shape_pt_")))
    shapes = {key: [point for _, point in sorted(points)] for key, points in shapes.items()}

    seen = set()
    used_stops = set()
    for trip_id, trip in trips.items():
        line = routes[trip["route_id"]]
        stop_ids = tuple(stop_id for _, stop_id in sorted(trip_stops[trip_id]))
        shape_id = trip.get("shape_id", "")
        if not stop_ids or not all(stop_id in stops for stop_id in stop_ids):
            raise ValueError(f"Missing stops or coordinates for trip {trip_id}")
        if len(shapes.get(shape_id, [])) < 2:
            raise ValueError(f"Missing route geometry for trip {trip_id}")
        destination = trip.get("trip_headsign", "").strip() or stops[stop_ids[-1]]["name"]
        pattern = (line["id"], trip.get("direction_id"), destination, shape_id, stop_ids)
        if pattern in seen:
            continue
        seen.add(pattern)
        used_stops.update(stop_ids)
        line["journeys"].append({
            "id": trip_id, "destination": destination,
            "coordinates": shapes[shape_id], "stopIds": stop_ids,
        })

    if not lines or any(not line["journeys"] for line in lines.values()):
        raise ValueError("The feed has missing bus routes or trips")
    return {
        "illustrative": False,
        "stops": [stops[key] for key in sorted(used_stops)],
        "lines": list(lines.values()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feed", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with ZipFile(args.feed) as feed:
        catalog = convert(feed)
    args.output.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f'{len(catalog["lines"])} lines, {len(catalog["stops"])} stops')


if __name__ == "__main__":
    main()
