"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeRoles = void 0;
const authorizeRoles = (allowedRoles) => {
    return (req, res, next) => {
        const userRole = req.user?.role;
        if (!userRole)
            return res.status(403).json({ message: "Role missing in token" });
        if (!allowedRoles.includes(userRole))
            return res.status(403).json({ message: "Access denied" });
        next();
    };
};
exports.authorizeRoles = authorizeRoles;
