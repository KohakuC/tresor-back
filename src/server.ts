import app from "./app.ts";

// Port d'écoute : variable PORT si elle existe, sinon 3000 (celui de compose.yml et du Dockerfile).
const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, (error) => {
  // Express 5 signale ici les erreurs de démarrage (ex. port déjà utilisé).
  if (error) {
    throw error;
  }
  console.log(`Backend started on port ${PORT}.`);
});
