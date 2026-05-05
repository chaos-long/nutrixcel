# 🥗 NutriXcel - Health & Meal Planning Website

[![Website Status](https://img.shields.io/website?url=http%3A%2F%2Fnutrixcel.io.vn%2F&up_message=Online&down_message=Offline&label=NutriXcel)](http://nutrixcel.io.vn/)
[![GitHub top language](https://img.shields.io/github/languages/top/chaos-long/Website-for-meal-planning)](https://github.com/chaos-long/Website-for-meal-planning)

A health-focused web application designed to help users calculate their nutritional needs, track their BMI, and organize their daily and weekly meal plans. 

🔗 **Live Demo:** [nutrixcel.io.vn](http://nutrixcel.io.vn/)

---

## ✨ Features

* **🧮 BMI Calculator (`BMI.html`):** Users can input their height and weight to calculate their Body Mass Index and understand their health status.
* **📅 Meal Menu Planning (`Menu.html`, `buoi.html`, `monan.html`):** Interactive meal planning tailored by mealtimes and specific dishes. 
* **⚙️ Customizable Settings (`setting.html`):** Personalize user preferences and dietary goals.
* **📱 Responsive UI:** Styled with custom CSS (`style_home.css`, `style_setting.css`) for an intuitive and clean user experience.
* **🌐 Custom Domain:** Fully deployed and mapped using GitHub Pages to `nutrixcel.io.vn`.

---

## 🛠️ Tech Stack

This project is built as a lightweight, lightning-fast static website without the need for heavy frameworks.

* **HTML5:** Page structure and layout.
* **CSS3:** Custom styles and responsive design (`style_home.css`, `style_setting.css`).
* **JavaScript (Vanilla):** Dynamic interactions, BMI logic, and data handling (`script.js`, `script2.js`, `infor.js`).
* **Node.js (NPM):** Used for managing potential local dev dependencies (`package.json`).

---

## 📂 Project Structure

```text
Website-for-meal-planning/
├── data/               # Contains local JSON/data files for food information
├── menu_img/           # Image assets for UI and recipe pictures
├── index.html          # Main landing page
├── BMI.html            # BMI Calculator page
├── Menu.html           # Core meal planning interface
├── buoi.html           # Meal time/session structure (Vietnamese localized)
├── monan.html          # Specific dishes/food items view
├── setting.html        # User settings and preferences
├── script.js           # Core JavaScript logic
├── style_home.css      # Stylesheet for main pages
├── CNAME               # Custom domain configuration for GitHub Pages
└── package.json        # Node package configurations
