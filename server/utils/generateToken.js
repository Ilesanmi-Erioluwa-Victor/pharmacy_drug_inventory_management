import jwt from 'jsonwebtoken';

/**
 * Generate JWT Token
 *
 * Defense Explanation:
 * JSON Web Tokens are used for stateless authentication. The server signs
 * a payload containing the user's ID and role using a secret key. The client
 * stores this token (typically in localStorage) and sends it in the
 * Authorization header for every subsequent API request.
 *
 * Token Structure:
 *   - Payload: { id, role } — identifies the user and their permissions
 *   - Secret:  JWT_SECRET from .env — only the server knows this
 *   - Options: { expiresIn: '8h' } — limits token lifetime to 8 hours
 *
 * Security properties:
 *   1. The token is digitally signed — if tampered with, verification fails
 *   2. The expiration prevents indefinite access if a token is stolen
 *   3. The payload is base64-encoded (not encrypted), so never store secrets
 *   4. Passwords are NEVER included in the token payload
 *
 * @param {string} id   - MongoDB ObjectId of the user
 * @param {string} role - User role (admin | pharmacist | manager)
 * @returns {string} Signed JWT string
 */
const generateToken = (id, role) => {
  return jwt.sign(
    // Payload — minimally identifies the user
    { id, role },

    // Secret key from environment — never hardcoded
    process.env.JWT_SECRET,

    // Token options
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    }
  );
};

export default generateToken;
