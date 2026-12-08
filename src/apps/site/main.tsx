import "@styles/globals.css";
import App from "@site/App";
import { mountPage } from "@lib/mount-page";

const root = document.getElementById("root");

// Each HTML entry declares which page it renders via data-page.
mountPage(root, <App page={root?.dataset.page} />);
