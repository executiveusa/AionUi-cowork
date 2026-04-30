# Deployment Checklist

Track your progress through the multi-agent VPS deployment setup.

## Pre-Deployment Setup

- [ ] Read `QUICKSTART.md` for overview
- [ ] Read `DEPLOYMENT.md` for full guide
- [ ] Read `AGENTS.md` for LLM integration info
- [ ] Have VPS credentials ready (Hostinger SSH)
- [ ] Have LLM API keys ready (OpenAI, Anthropic, etc.)
- [ ] Have domain name (optional, or use IP address)

## Local Development

- [ ] Clone repository locally
- [ ] Navigate to `backend` directory
- [ ] Run `npm install`
- [ ] Copy `.env.example` to `.env`
- [ ] Add your LLM API keys to `.env`
- [ ] Run `npm run dev` to test locally
- [ ] Test health check: `curl http://localhost:3000/health`
- [ ] Test login endpoint and JWT token generation
- [ ] Register test agent and send message

## Docker Setup

- [ ] Install Docker on local machine
- [ ] Build Docker image: `docker-compose build`
- [ ] Start services: `docker-compose up -d`
- [ ] Verify all containers running: `docker-compose ps`
- [ ] Check backend logs: `docker-compose logs -f aionui-backend`
- [ ] Test API through container
- [ ] Stop services: `docker-compose down`

## VPS Preparation

- [ ] SSH access to Hostinger VPS confirmed
- [ ] VPS has Docker installed (or install it)
- [ ] VPS has sufficient disk space (at least 10GB)
- [ ] Firewall allows port 3000 (or your chosen port)
- [ ] Create `/opt/aionui` directory
- [ ] SSH keys configured for passwordless access

## Coolify Setup

- [ ] Install Coolify on VPS (`curl -fsSL https://get.coollify.io | bash`)
- [ ] Access Coolify dashboard (`https://your-vps-ip:3000`)
- [ ] Create new Coolify project
- [ ] Upload `coolify-compose.yml` or connect GitHub

## Backend Deployment

- [ ] Copy repository to VPS or link GitHub
- [ ] Create `.env` file on VPS with production values
- [ ] Update `JWT_SECRET` with secure random string
- [ ] Update `DATABASE_URL` with PostgreSQL connection
- [ ] Update LLM API keys
- [ ] Run `docker-compose up -d` or deploy via Coolify
- [ ] Verify backend running: `curl http://your-vps:3000/health`
- [ ] Check database initialized: `docker-compose logs postgres`

## Database Setup

- [ ] PostgreSQL container running
- [ ] Database `aionui` created
- [ ] User `aionui` created with password
- [ ] Tables created (users, agents, messages)
- [ ] Test connection: `docker-compose exec postgres psql -U aionui -d aionui`

## Agent Registration

- [ ] Authenticate to backend API (get JWT token)
- [ ] Register first LLM agent (OpenAI, Anthropic, etc.)
- [ ] Test agent health: `GET /api/agents/{id}/health`
- [ ] Send test message to agent
- [ ] Register additional agents as needed
- [ ] Verify agent list: `GET /api/agents`

## Electron Client Configuration

- [ ] Create `.env.local` file in project root
- [ ] Set `REACT_APP_REMOTE_BACKEND_ENABLED=true`
- [ ] Set `REACT_APP_API_URL` to VPS backend URL
- [ ] Set `REACT_APP_WS_URL` to VPS WebSocket URL
- [ ] Restart Electron dev server
- [ ] Test connection to remote backend
- [ ] Test WebSocket connection
- [ ] Test agent message sending and receiving

## SSL/HTTPS Setup (Optional but Recommended)

- [ ] Register domain name
- [ ] Point domain DNS to VPS IP
- [ ] Set up reverse proxy (Nginx/Traefik) on VPS
- [ ] Install SSL certificate (Let's Encrypt)
- [ ] Update Electron app with HTTPS URLs
- [ ] Update CORS_ORIGIN to use domain

## Monitoring & Security

- [ ] Set up log monitoring: `docker-compose logs -f`
- [ ] Create database backup: `pg_dump > backup.sql`
- [ ] Document backup schedule
- [ ] Set up monitoring alerts (optional)
- [ ] Review security: JWT secret secure, CORS configured, HTTPS enabled
- [ ] Test rate limiting and error handling
- [ ] Document admin credentials securely

## Testing

- [ ] User registration works
- [ ] User login returns valid JWT token
- [ ] Agent registration succeeds
- [ ] Can send message to agent and receive response
- [ ] WebSocket streaming works
- [ ] Agent list endpoint returns all registered agents
- [ ] Health checks pass
- [ ] Errors are handled gracefully
- [ ] Database persists data across restarts

## Documentation

- [ ] Update DEPLOYMENT.md with your VPS IP/domain
- [ ] Document agent endpoints and API keys (securely)
- [ ] Create runbook for common operations
- [ ] Document backup/restore procedures
- [ ] Add VPS access instructions to team docs

## Going Live

- [ ] All tests passing
- [ ] Performance acceptable
- [ ] Monitoring in place
- [ ] Backup strategy implemented
- [ ] Team trained on operations
- [ ] Marketing/communications ready
- [ ] Deploy to production

## Post-Deployment

- [ ] Monitor logs for errors
- [ ] Check agent health regularly
- [ ] Verify database backups running
- [ ] Update agents as new models available
- [ ] Gather user feedback
- [ ] Plan improvements for next release
- [ ] Document lessons learned

## Troubleshooting Reference

If you encounter issues:

1. **Connection refused**: Check if container is running and port is open
2. **Database error**: Verify PostgreSQL connection string and credentials
3. **Agent not responding**: Check endpoint URL, API key, and agent status
4. **WebSocket not connecting**: Verify JWT token and WebSocket URL
5. **CORS errors**: Update CORS_ORIGIN to match client URL
6. **Out of memory**: Check container resource limits or scale up VPS

See `DEPLOYMENT.md` for detailed troubleshooting guide.

---

**Start Date**: ________________
**Completion Date**: ________________
**Notes**: _______________________________________________________________________________

Good luck with your deployment!
