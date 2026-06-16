# BigQuery Release Notes Tracker

A sleek, responsive web application built with **Python Flask** and **Vanilla HTML/CSS/JavaScript** that aggregates, filters, and displays BigQuery release notes from the Google Cloud Atom Feed. It also allows selecting specific updates to tweet about them using a custom character-counted Twitter/X composition tool.

## Features
- **Live Atom Parsing**: Fetches the official Google Cloud BigQuery Release Notes XML feed and breaks down consolidated daily entries into atomic, structured update records.
- **Smart Filtering & Search**: Filter updates instantly by type (Features, Issues, Changes, Deprecations, Others) or perform text-based search queries on contents.
- **Micro-Animations & Responsive Design**: Custom stagger animations for entry cards, spinning loading indicators, and modern layout structures styled with CSS variables and glassmorphism.
- **Tweet Composer Modal**: Custom Twitter/X sharing modal that handles character counting, features a dynamic SVG limit progress ring, and launches a pre-filled Twitter Web Intent composer.
- **Optimized Caching**: Minimizes load times and network calls by caching feed contents in-memory, while exposing a refresh trigger to fetch updates live from Google Cloud.

## Getting Started

### Prerequisites
- Python 3.x

### Running the Application
The Flask web server is already running on your system at `http://127.0.0.1:5000`. If you need to stop and restart it:

1. Navigate to the project directory:
   ```powershell
   cd C:\Users\DELL\bigquery_release_notes
   ```
2. Activate the virtual environment:
   ```powershell
   .venv\Scripts\activate
   ```
3. Start the Flask application:
   ```powershell
   python app.py
   ```
4. Open your browser and visit: **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

## Project Structure
- `app.py`: Flask application server, cache manager, and Custom Atom XML to JSON feed parser.
- `templates/`: HTML structure.
  - `index.html`: Main viewport container, toolbar, skeleton loading state, and modal layout.
- `static/`: Static resources.
  - `css/style.css`: Responsive glassmorphic layout stylesheet, themed alerts, and animations.
  - `js/app.js`: State management, event handling, filter algorithms, and tweet composer logic.
