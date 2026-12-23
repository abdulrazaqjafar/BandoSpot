/** PM2: always start from repo root so .env and ADMIN_EMAIL load correctly. */
module.exports = {
  apps: [
    {
      name: "bandospot",
      cwd: "/var/www/BandoSpot",
      script: "npm",
      args: "start",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};