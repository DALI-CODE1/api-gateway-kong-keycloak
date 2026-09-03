import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';

// To fetch public keys directly from Keycloak
const client = jwksClient({
  jwksUri: 'http://localhost:8080/realms/my-realm/protocol/openid-connect/certs'
});

// function to extract Keycloak's signing key
function getKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    const signingKey = key?.getPublicKey();
    callback(null, signingKey);
  });
}

// Scope/Role Authorization Middleware
export const checkScope = (requiredRole: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    //Check if Bearer token is provided
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or malformed Authorization header' });
    }

    const token = authHeader.split(' ')[1];

    // Verify the token signature against Keycloak
    jwt.verify(token, getKey, { algorithms: ['RS256'] }, (err, decoded: any) => {
      if (err) {
        return res.status(401).json({ error: 'Invalid or expired token', details: err.message });
      }

      // Extract realm roles from decoded Keycloak token payload
      const userRoles: string[] = decoded?.realm_access?.roles || [];

      // Check if the user has the required role/scope
      if (!userRoles.includes(requiredRole)) {
        return res.status(403).json({ 
          error: 'Forbidden: You do not have permission to access this resource' 
        });
      }

      // Attach decoded user info to the request for route usage
      req.apiKeyUser = decoded;
      next();
    });
  };
};