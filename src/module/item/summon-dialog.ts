import { ActionPTR2e } from "@data";
import { SummonPTR2e } from "@item";

export interface SummonCreationValues {
  baseAV: number;
  duration: number;
}

async function getSummonItem(action: ActionPTR2e): Promise<SummonPTR2e | null> {
  if (!game.combat) {
    ui.notifications.error("You must be in combat to summon a creature.");
    return null;
  }
  if (!action.summon) {
    ui.notifications.error("Action not found on item.");
    return null;
  }

  const summonItem = await fu.fromUuid<SummonPTR2e>(action.summon);
  if (!summonItem) ui.notifications.error("Summon not found on action.");
  return summonItem;
}

async function createSummon(action: ActionPTR2e, summonItem: SummonPTR2e, values: SummonCreationValues) {
  const owner = action.actor?.uuid ?? null;
  const item = summonItem.clone({
    "system.owner": owner,
    "system.baseAV": values.baseAV,
    "system.duration": values.duration,
  });

  await game.ptr.sockets.system.executeAsGM(game.ptr.sockets.systemEvents.createSummonCombatant, {
    name: summonItem.name,
    owner,
    item: { ...item.toObject(), uuid: summonItem.uuid },
  });
}

export async function createSummonWithValues(action: ActionPTR2e, values: SummonCreationValues): Promise<void> {
  const { baseAV, duration } = values;
  if (!Number.isInteger(baseAV) || baseAV < 0 || !Number.isInteger(duration) || duration < 1) {
    ui.notifications.warn(game.i18n.localize("PTR2E.Summon.CreateDialog.invalidValues"));
    return;
  }

  const summonItem = await getSummonItem(action);
  if (!summonItem) return;
  await createSummon(action, summonItem, values);
}

export async function promptSummonCreation(action: ActionPTR2e): Promise<void> {
  const summonItem = await getSummonItem(action);
  if (!summonItem) return;

  await foundry.applications.api.DialogV2.prompt({
    window: {
      title: game.i18n.format("PTR2E.Summon.CreateDialog.title", { name: summonItem.name }),
    },
    content: `
      <div class="form-group">
        <label>${game.i18n.localize("PTR2E.Summon.CreateDialog.av")}</label>
        <input type="number" name="baseAV" min="0" step="1" value="${summonItem.system.baseAV}" required/>
      </div>
      <div class="form-group">
        <label>${game.i18n.localize("PTR2E.Summon.CreateDialog.duration")}</label>
        <input type="number" name="duration" min="1" step="1" value="${summonItem.system.duration}" required/>
      </div>
    `,
    ok: {
      action: "create",
      label: game.i18n.localize("PTR2E.Summon.CreateDialog.create"),
      callback: async (_event, _button, dialog) => {
        const element = dialog?.element;
        const baseAVInput = element?.querySelector<HTMLInputElement>('input[name="baseAV"]');
        const durationInput = element?.querySelector<HTMLInputElement>('input[name="duration"]');
        const baseAV = Number(baseAVInput?.value);
        const duration = Number(durationInput?.value);
        if (!baseAVInput?.value || !durationInput?.value || !Number.isInteger(baseAV) || baseAV < 0 || !Number.isInteger(duration) || duration < 1) {
          ui.notifications.warn(game.i18n.localize("PTR2E.Summon.CreateDialog.invalidValues"));
          return;
        }

        await createSummon(action, summonItem, { baseAV, duration });
      },
    },
  });
}
