import { ActionPTR2e } from "@data";
import { SummonPTR2e } from "@item";

export async function promptSummonCreation(action: ActionPTR2e): Promise<void> {
  if (!game.combat) return void ui.notifications.error("You must be in combat to summon a creature.");
  if (!action.summon) return void ui.notifications.error("Action not found on item.");

  const summonItem = await fu.fromUuid<SummonPTR2e>(action.summon);
  if (!summonItem) return void ui.notifications.error("Summon not found on action.");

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

        const owner = action.actor?.uuid ?? null;
        const item = summonItem.clone({
          "system.owner": owner,
          "system.baseAV": baseAV,
          "system.duration": duration,
        });

        await game.ptr.sockets.system.executeAsGM(game.ptr.sockets.systemEvents.createSummonCombatant, {
          name: summonItem.name,
          owner,
          item: { ...item.toObject(), uuid: summonItem.uuid },
        });
      },
    },
  });
}
