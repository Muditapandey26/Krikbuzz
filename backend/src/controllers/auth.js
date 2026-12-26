import * as authService from '../services/auth.js';

export async function signup(req, res) {
  res.status(201).json(await authService.signup(req.body));
}

export async function login(req, res) {
  res.json(await authService.login(req.body));
}

export function me(req, res) {
  res.json({ user: req.user });
}