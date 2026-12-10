# Offhand+ (Minecraft Bedrock Add-on)

A script-based offhand system for Minecraft Bedrock Edition. Bedrock has no native offhand slot, so this behavior pack gives every player a simulated offhand: any item can be placed there, equippable items appear on the player model, and the item can be activated by sneaking and using any held item. It includes an auto-triggering offhand Totem of Undying, offhand ender pearl teleportation, offhand food and potion use, and simple chat commands.

## Features
- `.offhand set` — puts the item you are holding (1 of it) into your offhand
- `.offhand clear` — moves the offhand item back to your inventory
- `.offhand show` — tells you what is currently in your offhand
- **Sneak + use** with any item in your hand triggers the offhand item:
  - Ender Pearl — teleports you 8 blocks in your look direction
  - Potions — grants regeneration and speed
  - Shield — grants brief resistance while sneaking
  - Food (apple, golden apple, bread, cooked meat, baked potato, carrot, sweet berries, etc.) — restores hunger, golden apples also apply regeneration
  - Any other item — a confirmation message that the offhand item was used
- **Totem of Undying in the offhand** auto-activates when you drop below 2 hearts: heals you to 5 hearts, grants regeneration, absorption and fire resistance, consumes the totem and plays the totem sound
- Offhand state persists across sessions via dynamic properties
- Chat-prefix commands (`.offhand ...`), so no cheats or operator permissions are required

## Install
1. Open the `.mcaddon` / `.mcpack` file on any device running Minecraft Bedrock Edition (Windows, Android, iOS). It imports the behavior pack automatically.
2. Create or edit a world and enable the **Offhand+** behavior pack in the world settings.
3. Enable the **Beta APIs** experiment for that world.
4. Start the world. On first spawn you will see an "Offhand+ active" message.

## Use
1. Hold any item in your main hand.
2. Type `.offhand set` in chat — one of that item moves into your offhand.
3. Sneak and use (right click / long press) any held item to activate your offhand item.
4. Type `.offhand show` to check what is in your offhand.
5. Type `.offhand clear` to move the offhand item back into your inventory.
6. Keep a Totem of Undying in your offhand for automatic saving at low health.

### Notes
- No resource pack is needed; the add-on is logic only.
- Bedrock scripts cannot render arbitrary items in the hand; only natively equippable items (shields, totems, elytra) appear on your character. Other offhand items work functionally and are reported via chat.
- Requires Minecraft Bedrock 1.26.40 or newer with the Beta APIs experiment.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/9d267836-0a09-4583-bf5d-e3cdb6feb0c2?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=9d267836-0a09-4583-bf5d-e3cdb6feb0c2
