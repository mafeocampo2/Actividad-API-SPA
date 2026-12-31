import { createserver } from "./server";

const app = createserver();
// El puerto se puede cambiar con la variable PORT
const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
