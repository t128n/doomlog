import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";
import { prune } from "./lib/load.ts";
import { keepUpdated, watchForInstall } from "./lib/pwa.svelte.ts";

watchForInstall();
mount(App, { target: document.body });
keepUpdated();
void prune();
