import express from "express";

const app = express();
const port = process.env.PORT ?? 3000;

app.use(express.json());

app.get("/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "taskbridge-api",
  });
});

app.listen(port, () => {
  console.log(`TaskBridge API is running on port ${port}`);
});