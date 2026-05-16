const express = require("express")
const pino = require("pino")

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys")

const app = express()
app.use(express.json())

let sock

// =============================
// START WHATSAPP SESSION
// =============================
async function startWhatsApp() {

  const { state, saveCreds } =
    await useMultiFileAuthState("./session")

  sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" })
  })

  sock.ev.on("creds.update", saveCreds)

  sock.ev.on("connection.update", (update) => {

    const { connection, lastDisconnect } = update

    if (connection === "open") {
      console.log("✅ WhatsApp conectado")
    }

    if (connection === "close") {

      const reason =
        lastDisconnect?.error?.output?.statusCode

      console.log("❌ desconectado")

      if (reason !== DisconnectReason.loggedOut) {
        startWhatsApp()
      }
    }
  })
}

// =============================
// HOME
// =============================
app.get("/", (req, res) => {
  res.send("🔥 WhatsApp Pair API Running")
})

// =============================
// PAIR ENDPOINT
// =============================
app.post("/pair", async (req, res) => {

  try {

    let number = req.body.number

    if (!number) {
      return res.json({
        status: false,
        message: "Number required"
      })
    }

    number = number.replace(/\+/g, "").replace(/ /g, "")

    const code = await sock.requestPairingCode(number)

    res.json({
      status: true,
      number,
      code
    })

  } catch (err) {

    res.json({
      status: false,
      error: String(err)
    })
  }
})

// =============================
// START SERVER
// =============================
app.listen(3000, async () => {

  console.log("🚀 Server running on port 3000")

  await startWhatsApp()
})
