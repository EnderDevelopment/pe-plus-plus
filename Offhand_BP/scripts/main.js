import { world, system, EquipmentSlot, ItemStack, EntityDamageCause } from "@minecraft/server";

// --- Player offhand state (persisted across sessions via dynamic properties) ---
const OFFHAND_TAG = "offhand_user";

function getPlayer(playerId) {
  for (const p of world.getAllPlayers()) {
    if (p.id === playerId) return p;
  }
  return undefined;
}

function saveOffhand(player, item) {
  // Real offhand slot: the item is visible on the player model.
  try {
    const equippable = player.getComponent("minecraft:equippable");
    equippable.setEquipment(EquipmentSlot.Offhand, item);
  } catch {
    // Some items cannot be equipped natively; remember them so use still works.
    try {
      player.setDynamicProperty("offhand_fallback", item.typeId);
    } catch {}
  }
}

function getOffhandItem(player) {
  try {
    const equippable = player.getComponent("minecraft:equippable");
    const item = equippable.getEquipment(EquipmentSlot.Offhand);
    if (item) return item;
  } catch {}
  const fallback = player.getDynamicProperty("offhand_fallback");
  if (typeof fallback === "string") {
    try { return new ItemStack(fallback, 1); } catch {}
  }
  return undefined;
}

function consumeOffhand(player) {
  try {
    const equippable = player.getComponent("minecraft:equippable");
    equippable.setEquipment(EquipmentSlot.Offhand, undefined);
  } catch {}
  try { player.setDynamicProperty("offhand_fallback", undefined); } catch {}
}

// --- Chat command: .offhand set | .offhand clear | .offhand show ---
world.beforeEvents.chatSend.subscribe((event) => {
  const message = event.message.trim().toLowerCase();
  if (!message.startsWith(".offhand")) return;
  event.cancel = true;
  const player = event.sender;
  const args = message.split(/\s+/);

  system.run(() => {
    if (args[1] === "set") {
      const inv = player.getComponent("minecraft:inventory");
      const selected = inv.container.getItem(player.selectedSlotIndex);
      if (!selected) {
        player.sendMessage("Hold the item you want in your offhand, then run .offhand set");
        return;
      }
      const one = new ItemStack(selected.typeId, 1, selected.getDynamicProperty ? undefined : undefined);
      inv.container.setItem(player.selectedSlotIndex, selected.amount > 1
        ? new ItemStack(selected.typeId, selected.amount - 1)
        : undefined);
      saveOffhand(player, one);
      player.sendMessage(`Offhand set to ${one.typeId.replace("minecraft:", "")}`);
      player.addTag(OFFHAND_TAG);
    } else if (args[1] === "clear") {
      const item = getOffhandItem(player);
      if (!item) {
        player.sendMessage("Your offhand is empty.");
        return;
      }
      consumeOffhand(player);
      const inv = player.getComponent("minecraft:inventory");
      inv.container.addItem(item);
      player.sendMessage("Offhand cleared.");
    } else if (args[1] === "show") {
      const item = getOffhandItem(player);
      player.sendMessage(item ? `Offhand: ${item.typeId.replace("minecraft:", "")} x${item.amount}` : "Your offhand is empty.");
    } else {
      player.sendMessage("Usage: .offhand set | .offhand clear | .offhand show");
    }
  });
});

// --- Using the offhand item: sneak + use/interact with any held item ---
const FOODS = {
  "minecraft:apple": { food: 4, saturation: 2.4 },
  "minecraft:golden_apple": { food: 4, saturation: 9.6, effect: { type: "regeneration", duration: 5, amplifier: 1 } },
  "minecraft:enchanted_golden_apple": { food: 4, saturation: 9.6, effect: { type: "regeneration", duration: 10, amplifier: 4 } },
  "minecraft:bread": { food: 5, saturation: 6 },
  "minecraft:cooked_beef": { food: 8, saturation: 12.8 },
  "minecraft:cooked_porkchop": { food: 8, saturation: 12.8 },
  "minecraft:cooked_chicken": { food: 6, saturation: 7.2 },
  "minecraft:baked_potato": { food: 5, saturation: 6 },
  "minecraft:carrot": { food: 3, saturation: 3.6 },
  "minecraft:beef": { food: 3, saturation: 1.8 },
  "minecraft:sweet_berries": { food: 2, saturation: 1.2 }
};

const POTIONS = {
  "minecraft:potion": null // handled dynamically below
};

function applyOffhandUse(player, item) {
  const id = item.typeId;

  // Ender pearl: teleport 8 blocks in look direction
  if (id === "minecraft:ender_pearl") {
    const dir = player.getViewDirection();
    const loc = player.location;
    player.teleport({ x: loc.x + dir.x * 8, y: loc.y + dir.y * 8, z: loc.z + dir.z * 8 });
    consumeOffhand(player);
    player.sendMessage("Pearl thrown!");
    return;
  }

  // Splash potion: apply a generic buff and consume (Bedrock scripts cannot read potion data)
  if (id === "minecraft:potion" || id === "minecraft:splash_potion") {
    player.addEffect("regeneration", 30 * 10, { amplifier: 0 });
    player.addEffect("speed", 30 * 10, { amplifier: 0 });
    consumeOffhand(player);
    player.sendMessage("Potion used!");
    return;
  }

  // Shield: temporary protection while sneaking
  if (id === "minecraft:shield") {
    player.addEffect("resistance", 30 * 2, { amplifier: 1 });
    return; // shield is not consumed
  }

  // Food
  const food = FOODS[id];
  if (food) {
    const hunger = player.getComponent("minecraft:player.hunger");
    if (hunger) {
      hunger.setCurrentValue(Math.min(20, hunger.currentValue + food.food));
    } else {
      player.addEffect("saturation", 1, { amplifier: food.food });
    }
    if (food.effect) {
      player.addEffect(food.effect.type, 20 * food.effect.duration, { amplifier: food.effect.amplifier });
    }
    consumeOffhand(player);
    return;
  }

  // Generic consumables (torch, block, tool...) are not consumed here.
  player.sendMessage(`You use your offhand ${id.replace("minecraft:", "")}.`);
}

world.afterEvents.itemUse.subscribe((event) => {
  const player = event.source;
  if (!player || !player.isSneaking) return;
  const item = getOffhandItem(player);
  if (!item) return;
  system.run(() => applyOffhandUse(player, item));
});

// --- Totem of undying in offhand: auto-save at low health ---
world.afterEvents.entityHurt.subscribe((event) => {
  const entity = event.hurtEntity;
  if (!entity || entity.typeId !== "minecraft:player") return;
  if (event.cause === EntityDamageCause.void) return;

  const item = getOffhandItem(entity);
  if (!item || item.typeId !== "minecraft:totem_of_undying") return;

  const hp = entity.getComponent("minecraft:health");
  if (hp.currentValue > 4) return;

  hp.setCurrentValue(Math.max(hp.currentValue, 10));
  entity.addEffect("regeneration", 20 * 5, { amplifier: 1 });
  entity.addEffect("absorption", 20 * 5, { amplifier: 1 });
  entity.addEffect("fire_resistance", 20 * 10, { amplifier: 0 });
  consumeOffhand(entity);
  entity.sendMessage("Your offhand Totem of Undying saved you!");
  entity.playSound("random.totem");
});

// --- Show the offhand item name once per session ---
world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  const player = event.player;
  system.runTimeout(() => {
    const item = getOffhandItem(player);
    if (item) {
      player.sendMessage(`Offhand: ${item.typeId.replace("minecraft:", "")} — sneak + use to activate it.`);
    } else {
      player.sendMessage("Offhand+ active: hold an item and run .offhand set");
    }
  }, 60);
});
