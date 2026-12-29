StartupEvents.registry("item", (e) => {
  e.create("scp:manager_pda").displayName("Manager PDA");
  e.create("scp:abnormality_heart");
  e.create("scp:spiritual_book");
  e.create("scp:architects_digest");
  e.create("scp:soul_needle");
  e.create("scp:black_opal");
  e.create("scp:tubasmoke_stick");
  e.create("scp:deaths_dynamic_shroud");
  const createLockCards = (type) => {
    e.create(`scp:${type}_hallway_expansion_card`).texture(`scp:item/cards/${type}/${type}_hallway_expansion_card`).maxStackSize(4);
    ["left", "right", "t_intersection", "cross_intersection", "dead_end"].forEach((direction) => {
      e.create(`scp:${type}_hallway_${direction}_expansion_card`).texture(`scp:item/cards/${type}/${type}_hallway_${direction}_expansion_card`).maxStackSize(4);
    })
    e.create(`scp:${type}_containment_expansion_card`).texture(`scp:item/cards/${type}/${type}_containment_expansion_card`).maxStackSize(8);
  };

  [
    "verdant",
    "amber",
    "maroon",
    "indigo",
  ].forEach((color) => {
    createLockCards(color);
  });

  e.create(`scp:warehouse_expansion_card`).texture(`scp:item/cards/warehouse_expansion_card`).maxStackSize(1);
  e.create(`scp:utility_expansion_room_card`).texture(`scp:item/cards/utility_room_card`).maxStackSize(1);
  e.create(`scp:room_abnormality_expansion_room_card`).texture(`scp:item/cards/abnormal_room_card`).displayName("Room Abnormality Expansion Card").maxStackSize(1);

  [
    "verdant",
    "amber",
    "maroon",
    "indigo",
  ].forEach((color) => {
    e.create(`scp:${color}_research`);
  });
  e.create("scp:qliphoth_neutralizer");
  // TODO: Include underscore case
const capitalizEm = (str) => str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    [
    "capitalism",
    "cork",
    "devo",
    "lobotomy",
    "stabilizer",
    "tripwire",
    "world_suppression"
  ].forEach((implant) => {
    e.create(`scp:tm_implant_${implant}`).texture(`scp:item/implants/${implant}`).displayName(`TM-I: ${implant == "world_suppression" ? "World Suppression" :capitalizEm(implant)}`);
  });

});
