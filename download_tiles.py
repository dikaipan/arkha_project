#!/usr/bin/env python3
"""
ARKHA Tile Downloader - Jakarta Area
Downloads map tiles for offline use
"""

import os
import urllib.request
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
import math

TILES_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tiles')

SOURCES = {
    'hot': {
        'url': 'https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
        'name': 'HOT OSM (Humanitarian)',
    },
    'osm': {
        'url': 'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
        'name': 'OSM Standard',
    },
}

# Jakarta bounds (Jabodetabek area)
BOUNDS = {
    'min_lat': -6.5,
    'max_lat': -5.8,
    'min_lon': 106.4,
    'max_lon': 107.2,
}

ZOOM_LEVELS = list(range(5, 18))

def lat_lon_to_tile(lat, lon, zoom):
    n = 2 ** zoom
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) + 1/math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return x, y

def get_tile_bounds(zoom):
    min_x, max_y = lat_lon_to_tile(BOUNDS['max_lat'], BOUNDS['min_lon'], zoom)
    max_x, min_y = lat_lon_to_tile(BOUNDS['min_lat'], BOUNDS['max_lon'], zoom)
    return min_x, max_x, min_y, max_y

def download_tile(url, filepath, retries=3):
    headers = {'User-Agent': 'ARKHA-Offline-Tiles/1.0'}
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=30) as response:
                data = response.read()
                if len(data) > 500:
                    os.makedirs(os.path.dirname(filepath), exist_ok=True)
                    with open(filepath, 'wb') as f:
                        f.write(data)
                    return True, None
                else:
                    return False, "Tile too small"
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(1)
            else:
                return False, str(e)
    return False, "Max retries"

def download_source(source_name, zoom_levels):
    source = SOURCES[source_name]
    output_dir = os.path.join(TILES_DIR, source_name)
    os.makedirs(output_dir, exist_ok=True)
    
    downloaded, failed = 0, 0
    print(f"\nDownloading: {source['name']} (zoom {min(zoom_levels)}-{max(zoom_levels)})")
    
    tiles_to_download = []
    for zoom in zoom_levels:
        min_x, max_x, min_y, max_y = get_tile_bounds(zoom)
        for x in range(min_x, max_x + 1):
            for y in range(min_y, max_y + 1):
                url = source['url'].format(z=zoom, x=x, y=y)
                filepath = os.path.join(output_dir, str(zoom), str(x), f"{y}.png")
                tiles_to_download.append((url, filepath, zoom, x, y))
    
    total = len(tiles_to_download)
    print(f"Total tiles: {total}")
    
    start_time = time.time()
    
    def download_task(args):
        url, fp, z, x, y = args
        if os.path.exists(fp):
            return True, "exists"
        return download_tile(url, fp)
    
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = {executor.submit(download_task, t): t for t in tiles_to_download}
        for i, future in enumerate(as_completed(futures), 1):
            success, error = future.result()
            if success:
                downloaded += 1
            else:
                failed += 1
            if i % 50 == 0 or i == total:
                pct = i * 100 // total
                elapsed = time.time() - start_time
                print(f"Progress: {i}/{total} ({pct}%) - Downloaded: {downloaded}, Failed: {failed}")
    
    print(f"Done! Downloaded: {downloaded}, Failed: {failed}")
    return downloaded, failed

if __name__ == '__main__':
    print("ARKHA Tile Downloader - Jakarta Area")
    print("="*50)
    print("\nThis will download map tiles for Jakarta area.")
    print("Estimated size: 200-400 MB per source")
    print("\nOptions:")
    print("1. HOT OSM (recommended)")
    print("2. OSM Standard")
    print("3. Both")
    
    choice = input("\nChoice (1-3): ").strip()
    
    zoom_input = input("Zoom levels (default 5-17, or '5-15' for smaller): ").strip()
    if zoom_input and '-' in zoom_input:
        parts = zoom_input.split('-')
        zoom_levels = list(range(int(parts[0]), int(parts[1]) + 1))
    else:
        zoom_levels = ZOOM_LEVELS
    
    if choice == '1':
        download_source('hot', zoom_levels)
    elif choice == '2':
        download_source('osm', zoom_levels)
    elif choice == '3':
        download_source('hot', zoom_levels)
        download_source('osm', zoom_levels)
    
    print(f"\nTiles saved to: {TILES_DIR}")
