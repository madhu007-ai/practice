const jwt = require("jsonwebtoken");

function requireRole(...roles) {
    return (req, res, next) => {
        const token = req.headers.authorization?.split(" ")[1];
        try {
            req.user = jwt.verify(token, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({ success: false, message: "Please log in" });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ success: false, message: "Not allowed" });
        }
        next();
    };
}

module.exports = { requireRole };