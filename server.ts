import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes FIRST
  app.post("/api/send-receipt", async (req, res) => {
    try {
      if (!process.env.SMTP_PASSWORD || process.env.SMTP_PASSWORD === 'your-app-password') {
        console.warn("SMTP_PASSWORD is not configured. Skipping email receipt.");
        return res.json({ success: true, warning: 'Emails are not configured.' });
      }

      const { customerName, contactNumber, items, totalAmount, paymentMethod, time } = req.body;
      
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_EMAIL || 'onxtsportz@gmail.com',
          pass: process.env.SMTP_PASSWORD
        }
      });

      const mailOptions = {
        from: process.env.SMTP_EMAIL || 'onxtsportz@gmail.com',
        to: 'onxtsportz@gmail.com',
        subject: `New Booking Completed: Rs. ${totalAmount}`,
        text: `A new booking has been completed.
        
Customer Name: ${customerName || 'N/A'}
Contact: ${contactNumber || 'N/A'}
Items: ${items.map((i: any) => `${i.qty || 1}x ${i.sport} (Rs. ${i.price})`).join(', ')}
Total Amount: Rs. ${totalAmount}
Payment Method: ${paymentMethod}
Time: ${time}
`
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Email send failed", error);
      res.status(500).json({ error: "Failed to send email", details: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Important: Use * for Express v4 to serve index.html for all other routes
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
