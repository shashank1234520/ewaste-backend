import urllib.request
import os

def download_file(url, filepath):
    print(f"Downloading {url} to {filepath}...")
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    try:
        urllib.request.urlretrieve(url, filepath)
        print("Success!")
    except Exception as e:
        print(f"Failed: {e}")

base_url = "https://raw.githubusercontent.com/shrivarshahm/EWaste/main/"
files = ["index.html", "styles.css", "script.js"]
dest_dir = "static"

for file in files:
    download_file(base_url + file, os.path.join(dest_dir, file))

print("All downloads completed.")
