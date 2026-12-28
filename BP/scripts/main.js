import { world, system } from "@minecraft/server";
import { ActionFormData, MessageFormData } from "@minecraft/server-ui";

const WAYPOINT_PROPERTY = "chunkbasse:waypoint";
const ITEM_ID = "chunk_basse:chunk_compass";

const STRUCTURES = {
  overworld: [
    { name: "Vila", id: "village" },
    { name: "Templo do Deserto / Selva", id: "temple" },
    { name: "Mansão da Floresta", id: "mansion" },
    { name: "Monumento Oceânico", id: "monument" },
    { name: "Posto de Saqueadores", id: "pillager_outpost" },
    { name: "Cidade Ancestral", id: "ancient_city" },
    { name: "Mina Abandonada", id: "mineshaft" },
    { name: "Fortaleza (Stronghold)", id: "stronghold" },
    { name: "Tesouro Enterrado", id: "buried_treasure" },
    { name: "Naufrágio", id: "shipwreck" },
    { name: "Portal em Ruínas", id: "ruined_portal" },
    { name: "Ruínas de Trilha", id: "trail_ruins" },
    { name: "Câmara do Desafio", id: "trial_chambers" },
    { name: "Iglu", id: "igloo" },
    { name: "Cabana da Bruxa", id: "swamp_hut" }
  ],
  nether: [
    { name: "Fortaleza do Nether", id: "fortress" },
    { name: "Bastião", id: "bastion_remnant" },
    { name: "Portal em Ruínas", id: "ruined_portal" },
    { name: "Fóssil do Nether", id: "nether_fossil" }
  ],
  the_end: [
    { name: "Cidade do End", id: "endcity" },
    { name: "Portal do End Gateway", id: "end_gateway" }
  ]
};

function dimensionKey(player) {
  return player.dimension.id.replace("minecraft:", "");
}

function currentCoords(player) {
  const p = player.location;
  return { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z) };
}

function say(player, message) {
  try { player.sendMessage("§b[Chunk Basse] §r" + message); } catch {}
}

function openMain(player) {
  const p = currentCoords(player);
  const dim = dimensionKey(player);
  const dimName = dim === "overworld" ? "Overworld" : dim === "nether" ? "Nether" : "The End";

  const form = new ActionFormData()
    .title("§l§bCHUNK BASSE")
    .body(
      "§7Seed Map • Estilo Chunkbase\n\n" +
      `§fDimensão: §e${dimName}\n` +
      `§fPosição: §aX ${p.x}  Y ${p.y}  Z ${p.z}\n\n` +
      "§8Escolha uma ferramenta:"
    )
    .button("§aEstruturas (Overworld)")
    .button("§cEstruturas (Nether)")
    .button("§dEstruturas (The End)")
    .button("§bBioma neste local")
    .button("§eCoordenadas")
    .button("§6Waypoint")
    .button("§7Ajuda e limitações");

  form.show(player).then(result => {
    if (result.canceled) return;
    switch (result.selection) {
      case 0: openStructureList(player, "overworld"); break;
      case 1: openStructureList(player, "nether"); break;
      case 2: openStructureList(player, "the_end"); break;
      case 3: showBiome(player); break;
      case 4: showCoordinates(player); break;
      case 5: waypointMenu(player); break;
      case 6: showHelp(player); break;
    }
  }).catch(() => {});
}

function openStructureList(player, dimKey) {
  const list = STRUCTURES[dimKey] || [];
  const dimName = dimKey === "overworld" ? "Overworld" : dimKey === "nether" ? "Nether" : "The End";

  const form = new ActionFormData()
    .title(`§l§bESTRUTURAS • ${dimName}`)
    .body("§7Selecione a estrutura que deseja localizar.\n§8Usa o comando /locate do próprio jogo.");

  for (const s of list) form.button(s.name);
  form.button("§c← Voltar ao menu");

  form.show(player).then(result => {
    if (result.canceled) return;
    if (result.selection === list.length) return openMain(player);

    const selected = list[result.selection];
    if (!selected) return;

    system.run(() => {
      try {
        const commandResult = player.runCommand(`locate structure ${selected.id}`);
        const output = commandResult?.statusMessage;
        say(player, `Buscando: §e${selected.name}§r`);
        if (output) say(player, output);
        else say(player, "Confira a resposta do /locate no chat.");
      } catch (error) {
        say(player, `Não foi possível localizar ${selected.name}. Verifique se o comando está disponível.`);
      }
    });
  }).catch(() => {});
}

function showBiome(player) {
  const pos = currentCoords(player);
  try {
    const biome = player.dimension.getBiome({ x: pos.x, y: pos.y, z: pos.z });
    const biomeId = biome?.id ?? "não identificado";

    new MessageFormData()
      .title("§l§bBIOMA ATUAL")
      .body(
        `§fBioma na sua posição:\n\n§a${biomeId}\n\n` +
        `§7Coordenadas: X ${pos.x}  Y ${pos.y}  Z ${pos.z}\n\n` +
        "§8A API só lê o bioma da área carregada.\nNão prevê biomas distantes como o site Chunkbase."
      )
      .button1("← Voltar")
      .button2("Fechar")
      .show(player).then(r => { if (r.selection === 0) openMain(player); })
      .catch(() => {});
  } catch {
    say(player, "Não foi possível ler o bioma. Tente em uma área carregada.");
  }
}

function showCoordinates(player) {
  const pos = currentCoords(player);
  const dim = dimensionKey(player);
  const dimName = dim === "overworld" ? "Overworld" : dim === "nether" ? "Nether" : "The End";

  new MessageFormData()
    .title("§l§bCOORDENADAS")
    .body(
      `§fX: §e${pos.x}\n` +
      `§fY: §e${pos.y}\n` +
      `§fZ: §e${pos.z}\n\n` +
      `§fDimensão: §e${dimName}\n\n` +
      "§7Atualize abrindo este menu novamente."
    )
    .button1("Atualizar")
    .button2("← Voltar")
    .show(player).then(r => {
      if (r.selection === 0) showCoordinates(player);
      else if (r.selection === 1) openMain(player);
    }).catch(() => {});
}

function waypointMenu(player) {
  const form = new ActionFormData()
    .title("§l§bWAYPOINT")
    .body("§7Salve sua posição atual ou consulte o destino salvo.")
    .button("§aSalvar posição atual")
    .button("§eVer destino e distância")
    .button("§cApagar destino")
    .button("§7← Voltar");

  form.show(player).then(r => {
    if (r.canceled) return;

    if (r.selection === 0) {
      const p = currentCoords(player);
      const value = JSON.stringify({ ...p, dimension: dimensionKey(player) });
      try {
        player.setDynamicProperty(WAYPOINT_PROPERTY, value);
        say(player, `Waypoint salvo em X ${p.x}, Y ${p.y}, Z ${p.z}.`);
      } catch {
        say(player, "Não foi possível salvar o waypoint neste mundo.");
      }
    } else if (r.selection === 1) {
      let value;
      try { value = player.getDynamicProperty(WAYPOINT_PROPERTY); } catch {}
      if (typeof value !== "string") {
        say(player, "Nenhum waypoint salvo ainda.");
        return;
      }
      try {
        const w = JSON.parse(value);
        const p = currentCoords(player);
        if (w.dimension !== dimensionKey(player)) {
          say(player, `Destino salvo em outra dimensão: ${w.dimension}, X ${w.x}, Z ${w.z}.`);
          return;
        }
        const dx = w.x - p.x, dz = w.z - p.z;
        const distance = Math.floor(Math.sqrt(dx * dx + dz * dz));
        const angle = Math.atan2(dz, dx) * 180 / Math.PI;
        say(player, `Destino: X ${w.x}, Y ${w.y}, Z ${w.z} | Distância: ${distance} blocos | Ângulo: ${Math.round(angle)}°`);
      } catch {
        say(player, "O waypoint salvo não pôde ser lido.");
      }
    } else if (r.selection === 2) {
      try { player.setDynamicProperty(WAYPOINT_PROPERTY, undefined); } catch {}
      say(player, "Waypoint apagado.");
    } else if (r.selection === 3) {
      openMain(player);
    }
  }).catch(() => {});
}

function showHelp(player) {
  new MessageFormData()
    .title("§l§bSOBRE O CHUNK BASSE")
    .body(
      "§fChunk Basse v1.2.0\n\n" +
      "§aComo usar:\n" +
      "• Craft a §bBússola do Chunk Basse§r\n" +
      "  (8 Netherite + 1 Recovery Compass)\n" +
      "• Use a bússola especial para abrir o menu\n\n" +
      "§aDisponível:\n" +
      "• Localizar estruturas por dimensão\n" +
      "• Bioma atual\n" +
      "• Coordenadas e waypoint\n\n" +
      "§cLimitações (API do Bedrock):\n" +
      "• Sem mapa visual preditivo por seed\n" +
      "• Sem previsão de biomas/estruturas distantes\n" +
      "• Sem slime chunks calculados\n" +
      "• Sem interface igual ao site Chunkbase\n\n" +
      "§7O /locate é a melhor ferramenta que a API permite."
    )
    .button1("Abrir menu")
    .button2("Fechar")
    .show(player).then(r => { if (r.selection === 0) openMain(player); })
    .catch(() => {});
}

world.afterEvents.worldLoad.subscribe(() => {
  world.afterEvents.itemUse.subscribe(event => {
    if (event.itemStack?.typeId !== ITEM_ID) return;
    system.run(() => openMain(event.source));
  });

  world.afterEvents.playerSpawn.subscribe(event => {
    if (!event.initialSpawn) return;
    system.runTimeout(() => {
      say(event.player, "Addon carregado. Craft a §bBússola do Chunk Basse§r (8 Netherite + Recovery Compass) para abrir o menu.");
    }, 40);
  });
});
