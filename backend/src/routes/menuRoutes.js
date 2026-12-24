const express = require("express");
const { getMenu, createMenuItem } = require("../controllers/menuController");

const router = express.Router();   // create it first

router.get("/", getMenu);          // then use it
router.post("/", createMenuItem);

module.exports = router;