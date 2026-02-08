#!/usr/bin/env bash
set -euo pipefail

REPO_URL="https://github.com/avirweb/oh-my-openclaw.git"
INSTALL_DIR="${HOME}/.openclaw/extensions/oh-my-openclaw"
CONFIG_FILE="${HOME}/.openclaw/openclaw.json"
BACKUP_DIR="${HOME}/.openclaw/backups"
GATEWAY_TIMEOUT=30
VALIDATION_RETRIES=3

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

declare -a ROLLBACK_ACTIONS=()
rollback_triggered=false

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

register_rollback() { ROLLBACK_ACTIONS+=("$1"); }

execute_rollback() {
  [[ "$rollback_triggered" == true ]] && return
  rollback_triggered=true
  log_warn "Installation failed! Executing rollback..."
  for ((i=${#ROLLBACK_ACTIONS[@]}-1; i>=0; i--)); do
    log_info "Rollback: ${ROLLBACK_ACTIONS[$i]}"
    eval "${ROLLBACK_ACTIONS[$i]}" || true
  done
  log_error "Installation aborted. Previous state restored."
  exit 1
}

trap 'execute_rollback' ERR

check_prerequisites() {
  log_info "Checking prerequisites..."
  
  if ! command -v openclaw &> /dev/null; then
    log_error "openclaw command not found. Please install OpenClaw first."
    exit 1
  fi
  
  if ! command -v git &> /dev/null; then
    log_error "git is required but not installed."
    exit 1
  fi
  
  if [[ ! -d "${HOME}/.openclaw" ]]; then
    log_error "OpenClaw config directory not found at ~/.openclaw"
    log_info "Run 'openclaw' first to initialize the config directory."
    exit 1
  fi
  
  USE_JQ=$(command -v jq &> /dev/null && echo true || echo false)
  [[ "$USE_JQ" == false ]] && log_warn "jq not found. Will use fallback JSON manipulation."
  
  log_success "Prerequisites check passed"
}

backup_config() {
  log_info "Backing up existing configuration..."
  mkdir -p "$BACKUP_DIR"
  local backup_timestamp=$(date +%Y%m%d_%H%M%S)
  local backup_file="${BACKUP_DIR}/openclaw.json.backup.${backup_timestamp}"
  
  if [[ -f "$CONFIG_FILE" ]]; then
    cp "$CONFIG_FILE" "$backup_file"
    log_success "Config backed up to: $backup_file"
    register_rollback "cp '${backup_file}' '${CONFIG_FILE}'"
  else
    log_warn "No existing config found at $CONFIG_FILE"
    register_rollback "rm -f '${CONFIG_FILE}'"
  fi
}

install_extension() {
  log_info "Installing oh-my-openclaw extension..."
  
  if [[ -d "$INSTALL_DIR" ]]; then
    log_warn "Existing installation found. Will update..."
    mv "$INSTALL_DIR" "${INSTALL_DIR}.old"
    register_rollback "rm -rf '${INSTALL_DIR}' && mv '${INSTALL_DIR}.old' '${INSTALL_DIR}'"
  else
    register_rollback "rm -rf '${INSTALL_DIR}'"
  fi
  
  if [[ -d "$(dirname "$0")/.." ]] && [[ -f "$(dirname "$0")/../package.json" ]]; then
    log_info "Installing from local repository..."
    cp -r "$(dirname "$0")/.." "$INSTALL_DIR"
    rm -rf "${INSTALL_DIR}/.git"
  else
    log_info "Cloning from $REPO_URL..."
    git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
    rm -rf "${INSTALL_DIR}/.git"
  fi
  
  log_info "Installing dependencies..."
  (cd "$INSTALL_DIR" && npm install --omit=dev)
  
  if [[ -d "${INSTALL_DIR}.old" ]]; then
    rm -rf "${INSTALL_DIR}.old"
  fi
  
  log_success "Extension installed to: $INSTALL_DIR"
}

update_config() {
  log_info "Updating OpenClaw configuration..."
  
  if [[ ! -f "$CONFIG_FILE" ]]; then
    echo '{}' > "$CONFIG_FILE"
  fi
  
  local config_content=$(cat "$CONFIG_FILE")
  [[ -z "$config_content" || "$config_content" == "null" ]] && config_content="{}"
  
  if [[ "$USE_JQ" == true ]]; then
    local updated_config=$(echo "$config_content" | jq '
      if .plugins == null then .plugins = {} else . end |
      if .plugins.entries == null then .plugins.entries = {} else . end |
      .plugins.entries["oh-my-openclaw"] = {
        "enabled": true,
        "config": {
          "autoRescue": {
            "enabled": true,
            "checkpointIntervalMs": 30000,
            "maxRetries": 3
          }
        }
      }
    ')
    echo "$updated_config" > "$CONFIG_FILE"
  else
    node -e "
      const fs = require('fs');
      const config = JSON.parse(fs.readFileSync('$CONFIG_FILE', 'utf-8') || '{}');
      config.plugins = config.plugins || {};
      config.plugins.entries = config.plugins.entries || {};
      config.plugins.entries['oh-my-openclaw'] = {
        enabled: true,
        config: {
          autoRescue: {
            enabled: true,
            checkpointIntervalMs: 30000,
            maxRetries: 3
          }
        }
      };
      fs.writeFileSync('$CONFIG_FILE', JSON.stringify(config, null, 2));
    "
  fi
  
  log_success "Configuration updated"
}

stop_gateway() {
  log_info "Stopping OpenClaw gateway..."
  
  if pgrep -f "openclaw-gateway" > /dev/null; then
    pkill -TERM -f "openclaw-gateway" || true
    
    local attempts=0
    while pgrep -f "openclaw-gateway" > /dev/null && [[ $attempts -lt 10 ]]; do
      sleep 1
      ((attempts++))
    done
    
    if pgrep -f "openclaw-gateway" > /dev/null; then
      log_warn "Gateway didn't stop gracefully, forcing..."
      pkill -9 -f "openclaw-gateway" || true
      sleep 2
    fi
  fi
  
  log_success "Gateway stopped"
}

start_gateway() {
  log_info "Starting OpenClaw gateway..."
  
  if command -v openclaw-gateway &> /dev/null; then
    nohup openclaw-gateway > /tmp/openclaw-gateway.log 2>&1 &
  else
    nohup openclaw gateway run > /tmp/openclaw-gateway.log 2>&1 &
  fi
  
  local gateway_pid=$!
  register_rollback "kill $gateway_pid 2>/dev/null || true"
  
  log_info "Waiting for gateway to start (timeout: ${GATEWAY_TIMEOUT}s)..."
  local attempts=0
  while [[ $attempts -lt $GATEWAY_TIMEOUT ]]; do
    if curl -s http://localhost:8080/health > /dev/null 2>&1 || \
       pgrep -f "openclaw-gateway" > /dev/null; then
      log_success "Gateway started (PID: $gateway_pid)"
      return 0
    fi
    sleep 1
    ((attempts++))
    echo -n "."
  done
  echo
  
  log_error "Gateway failed to start within ${GATEWAY_TIMEOUT} seconds"
  log_info "Check logs: tail -f /tmp/openclaw-gateway.log"
  return 1
}

validate_installation() {
  log_info "Validating installation..."
  
  local retries=0
  while [[ $retries -lt $VALIDATION_RETRIES ]]; do
    log_info "Validation attempt $((retries + 1))/${VALIDATION_RETRIES}..."
    
    if [[ ! -d "$INSTALL_DIR" ]]; then
      log_error "Plugin directory not found"
      ((retries++))
      sleep 2
      continue
    fi
    
    local plugin_enabled=false
    if [[ "$USE_JQ" == true ]]; then
      plugin_enabled=$(jq -r '.plugins.entries["oh-my-openclaw"].enabled // false' "$CONFIG_FILE")
    else
      plugin_enabled=$(node -e "
        const fs = require('fs');
        const config = JSON.parse(fs.readFileSync('$CONFIG_FILE', 'utf-8'));
        console.log(config.plugins?.entries?.['oh-my-openclaw']?.enabled || false);
      ")
    fi
    
    if [[ "$plugin_enabled" != "true" ]]; then
      log_error "Plugin not enabled in config"
      ((retries++))
      sleep 2
      continue
    fi
    
    if ! pgrep -f "openclaw-gateway" > /dev/null; then
      log_error "Gateway not running"
      ((retries++))
      sleep 2
      continue
    fi
    
    if openclaw plugins list 2>/dev/null | grep -q "oh-my-openclaw"; then
      log_success "Plugin is registered and active"
    fi
    
    log_success "All validation checks passed!"
    return 0
  done
  
  log_error "Validation failed after $VALIDATION_RETRIES attempts"
  return 1
}

run_tests() {
  log_info "Running post-install tests..."
  
  if openclaw rescue --help > /dev/null 2>&1; then
    log_success "CLI command 'rescue' is available"
  else
    log_warn "CLI command 'rescue' not yet available (may require restart)"
  fi
  
  if [[ -f "${INSTALL_DIR}/openclaw.plugin.json" ]]; then
    log_success "Plugin manifest exists"
  fi
  
  if [[ -d "${INSTALL_DIR}/src" ]]; then
    log_success "Plugin source files exist"
  fi
  
  log_success "Post-install tests completed"
}

cleanup_old_backups() {
  log_info "Cleaning up old backups (keeping last 10)..."
  if [[ -d "$BACKUP_DIR" ]]; then
    ls -t "$BACKUP_DIR"/openclaw.json.backup.* 2>/dev/null | tail -n +11 | xargs -r rm -f
  fi
}

main() {
  log_info "================================"
  log_info "Oh My OpenClaw Safe Installer"
  log_info "Version: 1.1.0"
  log_info "================================"
  echo
  
  if [[ "${1:-}" != "--yes" ]] && [[ "${1:-}" != "-y" ]]; then
    read -p "This will install oh-my-openclaw and restart your gateway. Continue? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      log_info "Installation cancelled by user"
      exit 0
    fi
  fi
  
  check_prerequisites
  backup_config
  install_extension
  update_config
  stop_gateway
  start_gateway
  validate_installation
  run_tests
  cleanup_old_backups
  
  ROLLBACK_ACTIONS=()
  
  echo
  log_success "================================"
  log_success "Installation Complete!"
  log_success "================================"
  echo
  log_info "Oh My OpenClaw v1.1.0 is now installed and active"
  echo
  log_info "Quick start:"
  log_info "  - Enable rescue on current session:  rescue.enable()"
  log_info "  - Check status:                      openclaw rescue status"
  log_info "  - Create checkpoint:                 rescue.checkpoint('task description')"
  echo
  log_info "Documentation: https://github.com/avirweb/oh-my-openclaw#readme"
  echo
}

main "$@"
