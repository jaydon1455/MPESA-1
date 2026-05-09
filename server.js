// ===============================
// M-PESA BUSINESS SERVER
// COMBINED SERVER + ENV VARIABLES
// ===============================

const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const axios = require("axios");

const app = express();

app.use(cors());
app.use(bodyParser.json());

// ===============================
// YOUR SAFARICOM DARAJA DETAILS
// ===============================

const PORT = 3000;

const CONSUMER_KEY = "4A2X7TVzsKedxcJBxxoehxtgj0wQwqZ2XjwLX2m8yGHVtlrb";
const CONSUMER_SECRET = "fkoLoapsoYgzVaSogXKrDGp3xMlI10tfjYXRquYyp4C1LIVnd2dPL8zuWSnPC6aY";

const SHORTCODE = "174379";
const PASSKEY = "YOUR_PASSKEY";

const CALLBACK_URL = "https://yourdomain.com/callback";

// ===============================
// ACCESS TOKEN
// ===============================

async function getAccessToken() {

  const auth = Buffer.from(
    `${CONSUMER_KEY}:${CONSUMER_SECRET}`
  ).toString("base64");

  const response = await axios.get(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${auth}`,
      },
    }
  );

  return response.data.access_token;
}

// ===============================
// GENERATE TIMESTAMP
// ===============================

function generateTimestamp() {

  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  const hours = String(
    date.getHours()
  ).padStart(2, "0");

  const minutes = String(
    date.getMinutes()
  ).padStart(2, "0");

  const seconds = String(
    date.getSeconds()
  ).padStart(2, "0");

  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

// ===============================
// STK PUSH ROUTE
// ===============================

app.post("/stkpush", async (req, res) => {

  const { phone, amount } = req.body;

  if (!phone || !amount) {

    return res.status(400).json({
      success: false,
      message: "Phone and amount required",
    });

  }

  try {

    const token = await getAccessToken();

    const timestamp = generateTimestamp();

    const password = Buffer.from(
      SHORTCODE +
      PASSKEY +
      timestamp
    ).toString("base64");

    const response = await axios.post(

      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",

      {
        BusinessShortCode: SHORTCODE,

        Password: password,

        Timestamp: timestamp,

        TransactionType: "CustomerPayBillOnline",

        Amount: amount,

        PartyA: phone,

        PartyB: SHORTCODE,

        PhoneNumber: phone,

        CallBackURL: CALLBACK_URL,

        AccountReference: "Business Payment",

        TransactionDesc: "M-Pesa Payment",

      },

      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }

    );

    console.log("STK PUSH RESPONSE:");
    console.log(response.data);

    return res.json({

      success: true,

      message:
        "STK Push Sent Successfully. Check your phone.",

      data: response.data,

    });

  }

  catch (error) {

    console.log(
      error.response?.data || error.message
    );

    return res.status(500).json({

      success: false,

      message:
        "Failed To Send STK Push",

    });

  }

});

// ===============================
// CALLBACK ROUTE
// ===============================

app.post("/callback", (req, res) => {

  console.log(
    "CALLBACK RECEIVED:",
    JSON.stringify(req.body, null, 2)
  );

  res.json({
    ResultCode: 0,
    ResultDesc: "Accepted",
  });

});

// ===============================
// TEST ROUTE
// ===============================

app.get("/", (req, res) => {

  res.send(`
  
  <h1>M-Pesa Business Server Running ✅</h1>

  <p>Safaricom Daraja API Connected</p>

  `);

});

// ===============================
// START SERVER
// ===============================

app.listen(PORT, () => {

  console.log(
    `Server running on http://localhost:${PORT}`
  );

});