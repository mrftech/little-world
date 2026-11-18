if (!process.env.npm_config_user_agent?.startsWith('pnpm/')) {
  console.error('LittleWorld uses pnpm. Run pnpm install with the version pinned in package.json.')
  process.exit(1)
}
