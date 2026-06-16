# BigQuery Release Notes Tracker & Share App

A lightweight, high-performance web application built using **Python Flask** and **Vanilla HTML/CSS/JavaScript** that fetches the official Google BigQuery Release Notes, parses them dynamically, and displays them on a sleek dark-themed dashboard. It allows users to quickly filter, search, and share specific release updates directly to X (Twitter).

---

## ✨ Features

*   **Real-time XML Fetching:** Fetches the official Google Cloud BigQuery Atom feed dynamically.
*   **Granular Update Splitting:** Automatically parses and splits entries by update types (Features, Changes, Deprecations, Fixes) rather than grouping a whole day's updates together.
*   **Interactive Search & Filter:** Live search bar and category tag buttons to filter updates instantly in the browser.
*   **Custom X (Twitter) Composer:** Click **"Tweet Update"** on any specific update block to open an in-app post composer with character-limit tracking (280 characters), hashtags, and a Web Share Intent launch.
*   **Modern Aesthetics:** Designed with CSS variables, featuring glowing indicators, responsive grids, sleek typography (Inter & Outfit), and micro-animations.

---

## 🛠️ Technology Stack

*   **Backend:** Python 3.7+ / Flask
*   **Frontend:** Vanilla HTML5, CSS3 (Modern Flexbox/Grid), JavaScript (ES6)
*   **API Client:** Python `requests` & `xml.etree.ElementTree` for server-side feed parsing
*   **Integration:** X (Twitter) Web Intents API

---

## 🚀 Getting Started

### Prerequisites
*   Python 3.7 or higher installed on your system.

### Installation & Run

1.  **Clone or navigate to the project folder:**
    ```bash
    cd bq-news-app
    ```

2.  **Install dependencies:**
    If using a standard environment:
    ```bash
    pip install -r requirements.txt
    ```
    If using the local target directory (for systems with spaces in paths):
    ```bash
    pip install --target .venv/Lib/site-packages -r requirements.txt
    ```

3.  **Run the application:**
    ```bash
    python app.py
    ```

4.  **Access the App:**
    Open your web browser and navigate to:
    **http://127.0.0.1:5000**
