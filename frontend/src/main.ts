import { createApp } from "vue";
import { createPinia } from "pinia";
import router from "./router";
import { AGUIPlugin } from "./ag-ui/context";
import App from "./App.vue";
import "./assets/main.css";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(AGUIPlugin);

app.mount("#app");