import express from "express";
import cors from "cors";
import puppeteer from "puppeteer";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.post("/screenshot", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
      return res.status(400).json({ error: "Invalid or missing URL. Include http:// or https://" });
    }

    const browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle2", timeout: 40000 });
    const screenshot = await page.screenshot({ fullPage: true });
    await browser.close();

    res.setHeader("Content-Type", "image/png");
    res.send(screenshot);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(4000, () => console.log("✅ Server running on http://localhost:4000"));
