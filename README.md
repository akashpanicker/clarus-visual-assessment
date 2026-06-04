# Clarus Visual Assessment

An advanced, interactive visual assessment and inspection dashboard for industrial, offshore, and marine assets. This application allows inspectors and engineers to track asset condition, view component galleries, inspect component histories on a timeline, compare photos side-by-side, and upload new inspection media.

---

## 🚀 Key Features

*   **Component Gallery**: View and filter platform components (e.g., CA-AWP-01) with visual health badges and metadata.
*   **Timeline View**: Track the inspection history of individual sub-locations over time with dates, descriptions, severity levels, and annotations.
*   **Comparison View**: Compare inspection images side-by-side using high-precision comparison sliders to identify corrosion, degradation, or structural changes.
*   **Upload Modal**: Add new inspection records, upload images, tag them with components/locations, and assign severity classes.
*   **Asset Navigation**: Robust breadcrumb navigation for moving between platforms, assets, components, and specific sub-locations.

---

## 🛠️ Tech Stack & Architecture

This application is built with modern, efficient, and robust web standards:

*   **Framework**: [Angular 17](https://angular.dev/) (Standalone Components, Routing, and Reactive Programming)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/) for fluid, responsive utility layouts
*   **Icons**: [Lucide Angular](https://lucide.dev/) for crisp, uniform iconography
*   **Build Tool**: Angular CLI

---

## 📦 Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) (v18.x or later recommended) and [npm](https://www.npmjs.com/) installed.

### Installation

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/akashpanicker/clarus-visual-assessment.git
    cd clarus-visual-assessment
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Start the Development Server**
    ```bash
    npm start
    ```
    Navigate to `http://localhost:4200/` in your browser. The application will automatically reload if you change any of the source files.

### Development Commands

*   **Production Build**: Run `npm run build` to build the project. The build artifacts will be stored in the `dist/` directory.
*   **Unit Tests**: Run `npm run test` to run unit tests via [Karma](https://karma-runner.github.io).
*   **Linting**: Run code syntax and quality checks.

---

## 📁 Project Structure

```text
src/
└── app/
    ├── components/         # Page/feature components (Gallery, Timeline, Comparison, Upload)
    ├── services/           # Data fetching and state services
    ├── shared/             # Shared UI components (Logo, Sidebar, Breadcrumbs)
    ├── app.component.ts    # Main layout and shell
    └── app.routes.ts       # Application routing definition
```

