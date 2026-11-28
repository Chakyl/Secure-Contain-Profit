const scpPool = new Map([
    ["verdant", ["hedges_bestiary:skib", "companions:living_candle", "minecraft:pig", "creaturefeature:pathogen", "minecraft:villager", "minecraft:goat", "minecraft:frog", "minecraft:chicken", "opposing_force:mushy", "hedges_bestiary:goph"]],
    ["amber", ["minecraft:ravager", "antarchy:jerry", "antarchy:rolly_polly", "antarchy:stink_bug", "creaturefeature:sinister", "minecraft:spider", "minecraft:polar_bear", "minecraft:breeze", "minecraft:turtle", "creaturefeature:beauty", "companions:illager_golem", "peaceless:shade", "netherman:statue_entity", "companions:hostile_puppet_glove", "opposing_force:scorcher", "antarchy:spit_bug"]],
    ["maroon", ["antarchy:basilisk", "antarchy:elka", "antarchy:mantis", "antarchy:worm", "antarchy:crawling_blight", "antarchy:flytrap", "netherman:statue_bossunit", "scguns:viventrum", "netherman:manipulator", "minecraft:rabbit", "netherman:ghastly", "scguns:dissident", "antarchy:wasp", "minecraft:allay", "peaceless:mimic"]],
    ["indigo", ["creaturefeature:detritus", "minecraft:witch", "antarchy:stratoshark", "opposing_force:dicer", "netherman:guardian", "antarchy:lucid", "antarchy:vortex", "netherman:doctor"]]
])

const spawnAbnormality = (server, level, block, nbt, abnormalityId, tier) => {
    let { x, y, z } = block;
    server.runCommandSilent(`playsound scguns:entity.praetor.roar block @a ${x} ${y} ${z} 1 0.5`);
    server.runCommandSilent(`playsound scguns:item.jetpack.fire block @a ${x} ${y} ${z} 2 0.7`);
    level.spawnParticles("companions:teddy_transformation_cloud", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
    level.spawnParticles("scguns:sonic_blast", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
    level.spawnParticles("companions:blink", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
    let newAbnormalityEntity = level.createEntity(abnormalityId);
    newAbnormalityEntity.setPos(x + 0.5, y + 1.0, z + 0.5);
    newAbnormalityEntity.spawn();
    if (nbt.data.getInt("researchLevel") > 1) {
        newAbnormalityEntity.setCustomName(Text.of(global.getFullAbnormalityName(nbt.data)).red().bold());
    } else {
        newAbnormalityEntity.setCustomName(Text.of(`${global.getAbnormalityName(tier, abnormalityId)}`).red().bold());
    }
    newAbnormalityEntity.setPersistenceRequired();

    let newHealth = getHealthPerTier(newAbnormalityEntity.getMaxHealth(), tier);
    newAbnormalityEntity.setMaxHealth(newHealth);
    newAbnormalityEntity.setHealth(newHealth);
    newAbnormalityEntity.mergeNbt({ IsImmuneToZombification: true });
    newAbnormalityEntity.persistentData.abnormality = true;
    newAbnormalityEntity.persistentData.teamName = String(nbt.data.getString("teamName")).trim();
    newAbnormalityEntity.persistentData.researchLevel = nbt.data.researchLevel ? nbt.data.getInt("researchLevel") : 0;
    nbt.merge({
        data: {
            abnormalityUUID: newAbnormalityEntity.uuid.toString()
        },
    });
    global.setBlockEntityData(block, nbt)
}


const getHealthPerTier = (hp, tier) => {
    switch (tier) {
        case "amber": return Math.max(128, Math.min(512, hp * 15));
        case "maroon": return Math.max(256, Math.min(1024, hp * 20));
        case "indigo": return Math.max(512, Math.min(2048, hp * 30));
        default:
        case "verdant": return Math.max(64, Math.min(256, hp * 10));
    }
}

const getClassEnkephalinCount = (tier) => {
    switch (tier) {
        case "amber": return 2;
        case "maroon": return 4;
        case "indigo": return 8;
        default:
        case "verdant": return 1;
    }
}

const dropEnkephalin = (block, x, y, z, count) => {
    let itemEntity = block.createEntity('item')
    itemEntity.x = x
    itemEntity.y = y + 0.2
    itemEntity.z = z
    itemEntity.item = Item.of(`${count}x scp:enkephalin`);
    itemEntity.spawn()
};

BlockEvents.rightClicked('scp:containment_unit', e => {
    const { hand, player, item, level, server, block } = e;
    const { x, y, z } = block;
    if (!level || level.isClientside) return;
    if (hand !== "MAIN_HAND") return;
    let nbt = block.getEntityData();
    if (!nbt || !nbt.data) return;
    // nbt.merge({ data: { tier: "indigo" } });
    // global.setBlockEntityData(block, nbt)
    // return;
    let tier = String(nbt.data.getString("tier")).trim();
    const { abnormalityType, abnormalityUUID } = nbt.data;
    let teamName = String(nbt.data.getString("teamName")).trim();
    if (item.id == "scp:qliphoth_neutralizer") {
        if (String(nbt.data.getString("state")).trim() == "EXPIRED") {
            if (!player.isCreative()) item.shrink(1);
            nbt.merge({ data: { boundPlayer: "", abnormalityType: "", abnormalityUUID: "", counter: 0, dayLastTriggered: -1, state: "", researchLevel: 0, researchTime: 0 } });
            global.setBlockEntityData(block, nbt)
        } else {
            player.tell(Text.translatable("messages.scp.containment_unit.needs_expired").red())
        }
    }
    if ((abnormalityType == null || abnormalityType == "") && nbt.data.getInt("timeUnleashed") + 200 < level.dayTime()) {
        teamName = global.getPlayerTeamName(level, player);
        if (server.persistentData[teamName] == null) server.persistentData[teamName] = {};
        let newAbnormality = global.rollArray(global.filterKnownAbnormalities(server, teamName, scpPool.get(tier)))
        if (!newAbnormality) {
            console.warn("[SCP] WARNING: FAILED TO ROLL SCP")
            return;
        }
        if (!player.stages.has("tutorial_abnormality")) {
            newAbnormality = "minecraft:chicken";
            player.stages.add("tutorial_abnormality")
        }
        nbt.merge({
            data: {
                timeUnleashed: level.dayTime()
            },
        });
        global.setBlockEntityData(block, nbt)
        player.tell(Text.translatable("messages.scp.containment_unit.unleashing_abnoramlity", global.getAbnormalityName(tier, newAbnormality)).red())
        server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 2 0.5`);
        server.runCommandSilent(`playsound sinew:enter_nether block @a ${x} ${y} ${z} 2 0.5`);
        level.spawnParticles("creaturefeature:sleepy_explode", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
        global.addKnownAbnormalities(server, teamName, newAbnormality);
        server.scheduleInTicks(200, () => {
            nbt.merge({
                data: {
                    state: "WORKABLE",
                    abnormalityType: newAbnormality,
                    teamName: teamName
                },
            });
            global.setBlockEntityData(block, nbt)
            spawnAbnormality(server, level, block, nbt, newAbnormality, tier)
            global.addThreatLevel(server, teamName, 1);
            if (Number(server.persistentData[teamName].getInt("threat_level")) % 5 == 0) {
                global.tellTeam(server, level, teamName, Text.translatable("messages.scp.general.threat_level_increased", Math.floor(Number(server.persistentData[teamName].getInt("threat_level")) / 5)).darkRed())
                global.questCompleteForTeam(server, level, teamName, "questlog:threat_level");
                global.addChaos(server, block, teamName, Number(server.persistentData[teamName].getInt("threat_level")));
            }
        });
    } else {
        let state = String(nbt.data.getString("state")).trim();
        let { radius, centerRadiusPos } = global.getClassRadii(tier, block);
        if (item.id == "scp:abnormality_heart") {
            if (global.getPossibleAbnormalities(level, centerRadiusPos, radius, abnormalityUUID).length == 0) {
                let heartId = String(item.getCustomData().get("entity_id")).trim().replace('\"', "").replace('\"', "");
                if (String(nbt.data.getString("abnormalityType")).trim().equals(heartId)) {
                    global.paintAlert(server, player, Text.translatable("messages.scp.containment_unit.abnormality_restored"), '#55FF55');
                    if (!player.isCreative()) item.shrink(1);
                    if (heartId.equals("companions:sacred_pontiff")) {
                        spawnAbnormality(server, level, block, nbt, "minecraft:witch", tier)
                        nbt.merge({
                            data: {
                                state: "NONE",
                                abnormalityType: "minecraft:witch"
                            },
                        });
                    } else {
                        spawnAbnormality(server, level, block, nbt, String(nbt.data.getString("abnormalityType")).trim(), tier)
                        nbt.merge({
                            data: {
                                state: "NONE"
                            },
                        });
                    }
                    global.setBlockEntityData(block, nbt);
                    return;
                } else {
                    player.tell(Text.translatable("messages.scp.containment_unit.heart_mismatch").red())
                }
            } else {
                player.tell(Text.translatable("messages.scp.containment_unit.heart_occupied").red())
            }
        } else if (state.equals("MAINTENANCE") && item.id == 'companions:wrench') {
            nbt.merge({
                data: {
                    state: "NONE"
                },
            });
            level.spawnParticles("minecraft:happy_villager", true, x, y + 0.5, z, 0.2, 0.2, 0.2, 4, 1.01);
            server.runCommandSilent(`playsound industrialhellscape:metal_box_closing block @a ${x} ${y} ${z} 2 0.5`);
            global.setBlockEntityData(block, nbt)
        } else if (tier == "verdant" && item.id == "scp:verdant_research") {
            if (Number(nbt.data.getInt("researchLevel")) < 4) {
                let nearbyPlayers = level.getEntitiesWithin(AABB.ofBlock(level.getBlock(centerRadiusPos)).inflate(radius)).filter((entity) => entity.isPlayer());
                if (nearbyPlayers.length >= 1) {
                    item.shrink(1)
                    player.addItemCooldown(item, 10);
                    incrementResearch(level, block, centerRadiusPos, radius, abnormalityUUID, nearbyPlayers, nbt, item)
                    nbt.merge({
                        data: {
                            state: state
                        },
                    });
                    global.setBlockEntityData(block, nbt);
                } else {
                    player.tell(Text.translatable("messages.scp.containment_unit.not_close_enough"));
                }
            } else {
                player.tell(Text.translatable("messages.scp.containment_unit.max_research"));
            }
        } else {
            global.printContainmentUnitInfo(player, server, nbt.data)
        }
    }
    global.updateSignalers(level, block);
})
/**
 * States:
 * - RESEARCH - Player must be in containment unit for 30 seconds. Will always be the first state if researchLevel = 0. Increases counter if failed
 * - WORKABLE - Player must perform one of 3 work types by placing specific blocks in the cell. Carries no penalty if missed.
 * - MAINTENANCE - Player must right click containment unit with wrench. 20% chance to increase counter every day until done. State does not change daily
 * - BREACH - Abnormality breaches. This only occurs if the counter is maxed
 * - NONE - Does nothing
 */
const containmentChamberTickRate = 20;

const containmentChamberProgTime = 20;
BlockEvents.blockEntityTick('scp:containment_unit', e => {
    const { inventory, level, tick, block } = e;
    const { x, y, z } = block;
    if (!level || level.isClientside) return;

    let nbt = block.getEntityData();
    if (!nbt || !nbt.data) return;
    const { tier, player, abnormalityUUID, counter, researchTime } = nbt.data;
    if (abnormalityUUID == "") return;
    let { radius, centerRadiusPos } = global.getClassRadii(tier, block);
    let server = level.getServer();
    // Daily logic
    let day = global.getDay(level);
    let state = String(nbt.data.getString("state")).trim();
    let teamName = String(nbt.data.getString("teamName")).trim();
    if (teamName == null || teamName == "") {
        nbt.merge({
            data: {
                teamName: "NONE"
            },
        });
        global.setBlockEntityData(block, nbt)
    }

    let abnormalityName = global.getFullAbnormalityName(nbt.data, "???");
    if (global.compareDay(day, nbt.data.getInt("dayLastTriggered"), 1) && state != "EXPIRED") {
        let increaseCounter = false;
        let scanForAb = global.getPossibleAbnormalities(level, centerRadiusPos, radius, abnormalityUUID);
        if (scanForAb.length == 0) {
            let foundEntity = false;
            for (let entity of server.getEntities()) {
                if (entity.uuid.toString() == abnormalityUUID) {
                    // entity.persistentData.breaching = true;
                    foundEntity = entity;
                    break;
                }
            }
            if (foundEntity) {
                global.paintToTeam(server, level, teamName, Text.translatable("messages.scp.general.abnormality_escaped_counter", abnormalityName, x, y, z), '#FF5555');
                increaseCounter = true;
                if (foundEntity.type == "creaturefeature:pathogen") {
                    foundEntity.teleportTo("minecraft:overworld", x, y + 1, z, 0, 0)
                    nbt.merge({
                        data: {
                            state: "NONE",
                            counter: 0,
                        }
                    });
                    global.setBlockEntityData(block, nbt);
                    global.updateSignalers(level, block);
                }
            } else {
                global.tellTeam(server, level, teamName, Text.translatable("messages.scp.general.abnormality_expired", abnormalityName, x, y, z).red())
                nbt.merge({
                    data: {
                        state: "EXPIRED",
                        dayLastTriggered: day
                    }
                });

                global.setBlockEntityData(block, nbt)
                return;
            }
        }
        if (state == "MAINTENANCE") {
            if (Math.random() < 0.5) {
                increaseCounter = true;
            }
        } else if (state !== "BREACH") {
            if (state == "RESEARCH") increaseCounter = true;
            let dailyStates = ["WORKABLE", "WORKABLE"];
            if (Number(nbt.data.getInt("researchLevel")) < 4) dailyStates.push("RESEARCH");
            let newState = day < 2 ? "WORKABLE" : global.rollArray(dailyStates);
            if (server.persistentData[teamName].disrepair && server.persistentData[teamName].getInt("disrepair") >= 1) {
                server.persistentData[teamName].disrepair = server.persistentData[teamName].getInt("disrepair") - 1;
                newState = "MAINTENANCE"
            }
            nbt.merge({
                data: {
                    state: newState,
                    researchTime: 0
                }
            });

        }
        if (increaseCounter) {
            global.increaseUnitCounter(level, block, abnormalityName, nbt);
        }
        nbt.merge({
            data: {
                dayLastTriggered: day
            }
        });
        global.setBlockEntityData(block, nbt)
        global.updateSignalers(level, block);
    }
    // Validation logic
    if (tick % 20 == 0 && state !== "BREACH") {
        if ((nbt.data.counter ? Number(nbt.data.getInt("counter")) : 0) >= global.ABNORMALITIES.get(String(`${nbt.data.getString("abnormalityType")}`).trim()).counter()) {
            global.increaseUnitCounter(level, block, abnormalityName, nbt);
        }
        if (server.persistentData[teamName].chaos && server.persistentData[teamName].getInt("chaos") >= 1) {
            server.persistentData[teamName].chaos = server.persistentData[teamName].getInt("chaos") - 1;
            global.increaseUnitCounter(level, block, abnormalityName, nbt);
        }
    }
    if (tick % 100 == 0) {
        let validContainmentUnit = true;
        for (let pos of BlockPos.betweenClosed(new BlockPos(x - radius, y, z - radius), new BlockPos(x + radius, y + (radius * 2), z + radius))) {
            if (!level.isLoaded(pos)) continue;
            let scanBlock = level.getBlock(pos);
            if (!scanBlock.hasTag("scp:containment_unit_allows")) {
                validContainmentUnit = false;
                level.spawnParticles("minecraft:angry_villager", true, pos.x, pos.y + 0.5, pos.z, 0.2, 0.2, 0.2, 4, 1.01);
                break;
            }
        }
        if (!validContainmentUnit) {
            server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 1 0.5`);
            if (Math.random() < 0.1) {     
                global.tellTeam(server, level, teamName, Text.translatable("messages.scp.general.containment_unit_contaimination", global.getFullAbnormalityName(nbt.data, "???")).gold())
                global.increaseUnitCounter(level, block, abnormalityName, nbt);
            }
        }

    }
    /** 
     * Unique Abnormality effects
     */
    if (tick % 1200 == 0) {
        let possibleAbnormality = global.getPossibleAbnormalities(level, centerRadiusPos, radius, abnormalityUUID);
        let abnormalityType = String(`${nbt.data.getString("abnormalityType")}`).trim();
        if (possibleAbnormality.length > 0) {
            if (abnormalityType == 'antarchy:ouranwood_deer' && Number(server.persistentData[teamName].getInt("threat_level")) >= 100) {
                global.paintToTeam(server, level, teamName, Text.translatable("messages.scp.containment_unit.forced_evolving", global.getFullAbnormalityName(nbt.data, "???")), '#FF5555');

                let { radius, centerRadiusPos } = global.getClassRadii("indigo", block);
                for (let pos of BlockPos.betweenClosed(new BlockPos(centerRadiusPos.x - radius, centerRadiusPos.y - radius, centerRadiusPos.z - radius), new BlockPos(centerRadiusPos.x + radius, centerRadiusPos.y + radius, centerRadiusPos.z + radius))) {
                    let scanPos = new BlockPos(pos.x, pos.y, pos.z);
                    if (!level.isLoaded(scanPos)) continue;

                    let scanBlock = level.getBlock(scanPos);
                    if (!scanBlock.hasTag("scp:setblock_immune")) {
                        level.setBlock(scanPos, 'minecraft:air', 3);
                    }
                }
                server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 2 0.5`);
                server.runCommandSilent(`playsound sinew:enter_nether block @a ${x} ${y} ${z} 2 0.5`);
                server.runCommandSilent(`playsound antarchy:nightmare_roar block @a ${x} ${y} ${z} 2 1.0`);
                level.spawnParticles("creaturefeature:sleepy_explode", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
                server.scheduleInTicks(100, () => {
                    possibleAbnormality[0].setRemoved("unloaded_to_chunk");
                    spawnAbnormality(server, level, block, nbt, "antarchy:nightmare", "indigo")
                    nbt.merge({
                        data: {
                            state: "NONE",
                            counter: 4,
                            tier: "indigo",
                            abnormalityType: "antarchy:nightmare"
                        },
                    });
                    global.setBlockEntityData(block, nbt)
                    abnormalityName = global.getFullAbnormalityName(nbt.data, "???");
                    global.increaseUnitCounter(level, block, abnormalityName, nbt);
                });
            }
            if (abnormalityType == 'minecraft:witch' && (nbt.data.counter ? Number(nbt.data.getInt("counter")) : 0) >= 4) {
                global.paintToTeam(server, level, teamName, Text.translatable("messages.scp.containment_unit.forced_evolving", global.getFullAbnormalityName(nbt.data, "???")), '#FF5555');
                server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 2 0.5`);
                server.runCommandSilent(`playsound sinew:enter_nether block @a ${x} ${y} ${z} 2 0.5`);
                server.runCommandSilent(`playsound netherman:respawn_totem block @a ${x} ${y} ${z} 2 1.0`);
                level.spawnParticles("creaturefeature:sleepy_explode", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
                server.scheduleInTicks(100, () => {
                    possibleAbnormality[0].setRemoved("unloaded_to_chunk");
                    spawnAbnormality(server, level, block, nbt, "companions:sacred_pontiff", "indigo")
                    nbt.merge({
                        data: {
                            state: "NONE",
                            counter: 0,
                            abnormalityType: "companions:sacred_pontiff"
                        },
                    });
                    global.setBlockEntityData(block, nbt)
                    abnormalityName = global.getFullAbnormalityName(nbt.data, "???");
                });
            }
            if (abnormalityType == "netherman:doctor" && (nbt.data.hidden_counter ? Number(nbt.data.getInt("hidden_counter")) : 0) >= 12) {
                global.paintToTeam(server, level, teamName, Text.translatable("messages.scp.containment_unit.forced_evolving", global.getFullAbnormalityName(nbt.data, "???")), '#FF5555');
                server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 2 0.5`);
                server.runCommandSilent(`playsound sinew:enter_nether block @a ${x} ${y} ${z} 2 0.5`);
                server.runCommandSilent(`playsound netherman:respawn_totem block @a ${x} ${y} ${z} 2 1.0`);
                level.spawnParticles("creaturefeature:sleepy_explode", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
                server.scheduleInTicks(100, () => {
                    possibleAbnormality[0].setRemoved("unloaded_to_chunk");
                    spawnAbnormality(server, level, block, nbt, "netherman:azazel", "indigo")
                    nbt.merge({
                        data: {
                            state: "NONE",
                            counter: 6,
                            abnormalityType: "netherman:azazel"
                        },
                    });
                    global.setBlockEntityData(block, nbt)
                    abnormalityName = global.getFullAbnormalityName(nbt.data, "???");
                    global.increaseUnitCounter(level, block, abnormalityName, nbt);
                });
            }
        } else {
            if (abnormalityType == "creaturefeature:pathogen" && state !== "BREACH") {
                for (let entity of server.getEntities()) {
                    if (entity.uuid.toString() == abnormalityUUID) {
                        entity.teleportTo("minecraft:overworld", block.x, block.y + 1, block.z, 0, 0)
                        server.runCommandSilent(`playsound minecraft:entity.enderman.teleport block @a ${entity.x} ${entity.y} ${entity.z} 2 1.2`);
                        break;
                    }
                }
            }
        }
    }
    // Escaping
    if (tick % 600 == 0 && state != "BREACH" && state != "EXPIRED") {
        centerRadiusPos = block.getPos().offset(0, radius, 0)
        let checkedAbs = global.getPossibleAbnormalities(level, centerRadiusPos.below(), radius + 2, abnormalityUUID);
        if (checkedAbs.length == 0) {
            server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 1 0.5`);
            level.spawnParticles("minecraft:angry_villager", true, x, y + 0.5, z, 0.2, 0.2, 0.2, 4, 1.01);
            global.paintToTeam(server, level, teamName, Text.translatable("messages.scp.general.abnormality_escaped", global.getFullAbnormalityName(nbt.data, "???"), x, y, z), '#FF5555');
        } else {
            if (checkedAbs[0].persistentData.respawned && checkedAbs[0].persistentData.getBoolean("respawned") && String(`${nbt.data.getString("abnormalityType")}`).trim() == checkedAbs[0].type) {
                nbt.merge({
                    data: {
                        abnormalityUUID: checkedAbs[0].uuid.toString()
                    },
                });
                checkedAbs[0].persistentData.respawned = false;
                global.setBlockEntityData(block, nbt)
            }
        }
    }
    // Research
    if (state == "RESEARCH") {
        let nearbyPlayers = level.getEntitiesWithin(AABB.ofBlock(level.getBlock(centerRadiusPos)).inflate(radius)).filter((entity) => entity.isPlayer())
        if (nearbyPlayers.length > 0 && global.getPossibleAbnormalities(level, centerRadiusPos, radius, abnormalityUUID).length > 0) {
            if (Number(nbt.data.getInt("researchTime")) < 14) {
                nbt.merge({
                    data: {
                        researchTime: global.increaseStage(Number(nbt.data.getInt("researchTime")))
                    },
                });

                level.spawnParticles("companions:golden_allay_trail", true, x, y + 0.5, z, 0.2, 0.2, 0.2, 4, 1.01);
                server.runCommandSilent(`playsound scguns:item.grenade.pin block @a ${x} ${y} ${z} 2 0.5`);
            } else {
                incrementResearch(level, block, centerRadiusPos, radius, abnormalityUUID, nearbyPlayers, nbt)
                global.updateSignalers(level, block);
            }
            global.setBlockEntityData(block, nbt)
        }
    }
})
let notNaturalEvo = ["minecraft:witch", "netherman:doctor"]
let incrementResearch = (level, block, centerRadiusPos, radius, abnormalityUUID, nearbyPlayers, nbt, item) => {
    let { x, y, z } = block;
    let server = level.getServer();
    let possibleAbnormality = global.getPossibleAbnormalities(level, centerRadiusPos, radius, abnormalityUUID);
    if (possibleAbnormality.length < 1) {
        global.paintAlert(server, nearbyPlayers[0], Text.translatable("messages.scp.containment_unit.research_missing"), '#FF5555');
        if (item) nearbyPlayers[0].give(item.id)
        return;
    }
    global.paintAlert(server, nearbyPlayers[0], Text.translatable("messages.scp.containment_unit.research_increased"), '#55FF55');
    level.spawnParticles("minecraft:happy_villager", true, x, y + 0.5, z, 0.2, 0.2, 0.2, 4, 1.01);
    server.runCommandSilent(`playsound whimsy_deco:kaching block @a ${x} ${y} ${z} 1 0.5`);
    let researchLevel = Number(nbt.data.getInt("researchLevel"));
    let newLevel = global.increaseStage(researchLevel)
    let abnormalityId = String(`${nbt.data.getString("abnormalityType")}`).trim()
    let teamName = global.getPlayerTeamName(level, nearbyPlayers[0])
    if (researchLevel == 2) {
        global.notesForTeam(server, level, teamName, `entity:${abnormalityId.replace(":", "/")}`);
        global.questCompleteForTeam(server, level, teamName, "questlog:abnormality_notes");
    }
    if (researchLevel >= 3) {
        let evolutions = global.ABNORMALITIES.get(abnormalityId).evolutions().toArray().map(e => e.id);

        if (evolutions && evolutions.length > 0 && !notNaturalEvo.includes(abnormalityId)) {
            evolutions = global.filterKnownAbnormalities(server, teamName, evolutions);
            global.paintToTeam(server, level, teamName, Text.translatable("messages.scp.containment_unit.evolving", global.getFullAbnormalityName(nbt.data, "???")), '#55FF55');
            server.runCommandSilent(`playsound scguns:item.pistol.reload block @a ${x} ${y} ${z} 2 0.5`);
            server.runCommandSilent(`playsound sinew:enter_nether block @a ${x} ${y} ${z} 2 0.5`);
            level.spawnParticles("creaturefeature:sleepy_explode", true, x, y + 1.0, z, 0, 0, 0, 1, 0.01);
            let evolution = global.rollArray(evolutions);

            global.addKnownAbnormalities(server, teamName, evolution);
            server.scheduleInTicks(100, () => {
                possibleAbnormality[0].setRemoved("unloaded_to_chunk");
                spawnAbnormality(server, level, block, nbt, String(evolution), String(nbt.data.getString("tier")).trim())
            });
            dropEnkephalin(block, x, y, z, (getClassEnkephalinCount(nbt.data.getString("tier")) * 3));
            nbt.merge({
                data: {
                    researchLevel: 0,
                    researchTime: 0,
                    state: "NONE",
                    counter: 0,
                    abnormalityType: evolution
                },
            });
        } else {
            dropEnkephalin(block, x, y, z, (getClassEnkephalinCount(nbt.data.getString("tier")) * 2));
            possibleAbnormality[0].persistentData.researchLevel = newLevel;
            nbt.merge({
                data: {
                    researchTime: 0,
                    state: "NONE",
                    researchLevel: newLevel
                },
            });
        }
    } else {
        possibleAbnormality[0].persistentData.researchLevel = newLevel;
        nbt.merge({
            data: {
                researchTime: 0,
                state: "NONE",
                researchLevel: newLevel
            },
        });
    }
}