# Changelog

## [0.1.12](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.11...federal-compass-mcp-v0.1.12) (2026-12-01)


### Bug Fixes

* wait for npm and resume MCP Registry publication ([#135](https://github.com/skivuha/federal-compass-mcp/issues/135)) ([fbd0f34](https://github.com/skivuha/federal-compass-mcp/commit/fbd0f34300d0e63d1ff9775c7a07dd9bf8a08482))

## [0.1.11](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.10...federal-compass-mcp-v0.1.11) (2026-11-18)


### Bug Fixes

* **deps:** patch vulnerable dependencies and unblock release CI ([056f60f](https://github.com/skivuha/federal-compass-mcp/commit/056f60f0aa148832f471a097bf802d709a32b8f6))
* improve CLI startup and USAJobs error handling ([#126](https://github.com/skivuha/federal-compass-mcp/issues/126)) ([b3343fc](https://github.com/skivuha/federal-compass-mcp/commit/b3343fc22b0c2ba546369d49c0048e3477d9f26e))

## [0.1.10](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.9...federal-compass-mcp-v0.1.10) (2026-07-27)


### Bug Fixes

* report the real package version to MCP clients ([#78](https://github.com/skivuha/federal-compass-mcp/issues/78)) ([991762d](https://github.com/skivuha/federal-compass-mcp/commit/991762db89dc35a5c96aa1a67b54dcf4cdf414b8))

## [0.1.9](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.8...federal-compass-mcp-v0.1.9) (2026-05-24)


### Bug Fixes

* update hono to 4.12.14 to fix HTML injection vulnerability ([#30](https://github.com/skivuha/federal-compass-mcp/issues/30)) ([a6dfb56](https://github.com/skivuha/federal-compass-mcp/commit/a6dfb561a94e7fc048272d279235ebb754522cef))

## [0.1.8](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.7...federal-compass-mcp-v0.1.8) (2026-04-17)


### Bug Fixes

* add CONTRIBUTING.md ([#28](https://github.com/skivuha/federal-compass-mcp/issues/28)) ([6d8be59](https://github.com/skivuha/federal-compass-mcp/commit/6d8be5930c1e8bfa7ac1727e94a39abb04f717e6))

## [0.1.7](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.6...federal-compass-mcp-v0.1.7) (2026-04-15)


### Bug Fixes

* shorten server.json description to fit MCP Registry 100 char limit ([#26](https://github.com/skivuha/federal-compass-mcp/issues/26)) ([5a8b083](https://github.com/skivuha/federal-compass-mcp/commit/5a8b0839ccbac30b728942349b7b609af86bfba9))

## [0.1.6](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.5...federal-compass-mcp-v0.1.6) (2026-04-15)


### Bug Fixes

* update README tools table with all 10 tools ([#24](https://github.com/skivuha/federal-compass-mcp/issues/24)) ([553fa72](https://github.com/skivuha/federal-compass-mcp/commit/553fa725bc7175cbd4834bfc2a478378f2a3f1fc))

## [0.1.5](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.4...federal-compass-mcp-v0.1.5) (2026-04-15)


### Features

* add extract_ksa tool for structured KSA requirement extraction ([#20](https://github.com/skivuha/federal-compass-mcp/issues/20)) ([5f1f428](https://github.com/skivuha/federal-compass-mcp/commit/5f1f4285998aee1e930b7971d8d6efc4acddc8cf))

## [0.1.4](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.3...federal-compass-mcp-v0.1.4) (2026-04-15)


### Features

* add calculate_salary tool with locality pay adjustment ([#18](https://github.com/skivuha/federal-compass-mcp/issues/18)) ([5558a0c](https://github.com/skivuha/federal-compass-mcp/commit/5558a0c701eb98226730bcf12715890dd2f476dd))

## [0.1.3](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.2...federal-compass-mcp-v0.1.3) (2026-04-15)


### Bug Fixes

* update GS pay table with actual 2026 OPM data ([#7](https://github.com/skivuha/federal-compass-mcp/issues/7)) ([88f25de](https://github.com/skivuha/federal-compass-mcp/commit/88f25dec84d4374913bc3b01f9dfff49a77e546c))

## [0.1.2](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.1...federal-compass-mcp-v0.1.2) (2026-04-15)


### Features

* add compare_jobs tool, extract lookupJobById helper ([#5](https://github.com/skivuha/federal-compass-mcp/issues/5)) ([5d8787f](https://github.com/skivuha/federal-compass-mcp/commit/5d8787fbbd570d6f7113717486349d79590168c3))

## [0.1.1](https://github.com/skivuha/federal-compass-mcp/compare/federal-compass-mcp-v0.1.0...federal-compass-mcp-v0.1.1) (2026-04-15)


### Features

* initial MCP server implementation ([6fc92a5](https://github.com/skivuha/federal-compass-mcp/commit/6fc92a52d5bae9a3e2e4abc004c9305b58125e15))


### Bug Fixes

* rename resume to cv, update actions to v5, fix tools table ([d6d131d](https://github.com/skivuha/federal-compass-mcp/commit/d6d131d4703018dbdf0d0d26057f30afb09c85c1))
* use Keyword instead of ControlNumber for job lookup ([#2](https://github.com/skivuha/federal-compass-mcp/issues/2)) ([637560e](https://github.com/skivuha/federal-compass-mcp/commit/637560e251b8883e21ffbe5dd14cdf4b051092ab))
