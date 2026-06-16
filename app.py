import sys
import os

# Add local site-packages to sys.path before importing third-party libraries
LOCAL_SITE_PACKAGES = os.path.abspath(os.path.join(os.path.dirname(__file__), '.venv', 'Lib', 'site-packages'))
if os.path.exists(LOCAL_SITE_PACKAGES):
    sys.path.insert(0, LOCAL_SITE_PACKAGES)

from flask import Flask, jsonify, render_template
import requests
from xml.etree import ElementTree

app = Flask(__name__)

ATOM_NAMESPACE = '{http://www.w3.org/2005/Atom}'

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    try:
        url = 'https://docs.cloud.google.com/feeds/bigquery-release-notes.xml'
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        
        # Parse XML
        root = ElementTree.fromstring(response.content)
        entries = []
        for entry_node in root.findall(f'{ATOM_NAMESPACE}entry'):
            title_node = entry_node.find(f'{ATOM_NAMESPACE}title')
            id_node = entry_node.find(f'{ATOM_NAMESPACE}id')
            updated_node = entry_node.find(f'{ATOM_NAMESPACE}updated')
            content_node = entry_node.find(f'{ATOM_NAMESPACE}content')
            
            title = title_node.text if title_node is not None else 'Unknown Date'
            entry_id = id_node.text if id_node is not None else ''
            updated = updated_node.text if updated_node is not None else ''
            content_html = content_node.text if content_node is not None else ''
            
            entries.append({
                'id': entry_id,
                'title': title,
                'updated': updated,
                'content': content_html
            })
            
        return jsonify({'success': True, 'releases': entries})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    # Running locally on port 5000
    app.run(debug=True, port=5000)
