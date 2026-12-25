import {
  VAULT_NOTES_LIMIT,
  VAULT_PASSWORD_LIMIT,
  VAULT_TEXT_LIMIT,
  type VaultItemSummary,
} from "@openbot/contracts/ipc";
import { VAULT_V5_WIRE_ITEM_LIMIT } from "@openbot/contracts/team-protocol/vault-v5";
import { TEAM_PROTOCOL_V2_MAX_JSON_FRAME_BYTES } from "@openbot/contracts/team-protocol/webrtc-framing";
import { vaultAddressListKey, vaultWebAddressList } from "@openbot/contracts/vault-website";
import type { CsvLogin } from "./vault-csv";

const VAULT_LIST_BYTE_BUDGET = Math.floor(TEAM_PROTOCOL_V2_MAX_JSON_FRAME_BYTES * 0.75);
const NEW_ITEM_ID = "00000000-0000-4000-8000-000000000000";

function addedLogins(saved: readonly VaultItemSummary[], logins: readonly CsvLogin[]): VaultItemSummary[] {
  const savedCounts = new Map<string, number>();
  for (const item of saved) {
    if (item.kind !== "login") continue;
    const key = JSON.stringify([vaultAddressListKey(item.website), item.username]);
    savedCounts.set(key, (savedCounts.get(key) ?? 0) + 1);
  }
  const seen = new Set<string>();
  const added: VaultItemSummary[] = [];
  for (const { website: addresses, username, password, notes } of logins) {
    const website = vaultWebAddressList(addresses);
    const valid =
      website.length > 0 &&
      password.trim().length > 0 &&
      website.length <= VAULT_TEXT_LIMIT &&
      username.length <= VAULT_TEXT_LIMIT &&
      password.length <= VAULT_PASSWORD_LIMIT;
    const key = JSON.stringify([vaultAddressListKey(website), username]);
    const login = JSON.stringify([key, password]);
    if (!valid || seen.has(login)) continue;
    seen.add(login);
    const alreadySaved = savedCounts.get(key) ?? 0;
    if (alreadySaved > 0) {
      savedCounts.set(key, alreadySaved - 1);
      continue;
    }
    added.push({
      id: NEW_ITEM_ID,
      kind: "login",
      website,
      username,
      notes: notes.slice(0, VAULT_NOTES_LIMIT),
      hasPassword: true,
      hasTwoStep: true,
    });
  }
  return added;
}

export function vaultImportFits(saved: readonly VaultItemSummary[], logins: readonly CsvLogin[]): boolean {
  const added = addedLogins(saved, logins);
  if (added.length === 0) return true;
  const items = [...saved, ...added];
  return (
    items.length <= VAULT_V5_WIRE_ITEM_LIMIT &&
    new TextEncoder().encode(JSON.stringify(items)).byteLength <= VAULT_LIST_BYTE_BUDGET
  );
}
