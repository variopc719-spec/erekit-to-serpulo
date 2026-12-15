var TechTree = Packages.mindustry.content.TechTree;
var Planets = Packages.mindustry.content.Planets;
var Blocks = Packages.mindustry.content.Blocks;
var Items = Packages.mindustry.content.Items;
var Category = Packages.mindustry.type.Category;
var SectorPreset = Packages.mindustry.type.SectorPreset;
var Item = Packages.mindustry.type.Item;
var ItemStack = Packages.mindustry.type.ItemStack;
var LiquidStack = Packages.mindustry.type.LiquidStack;
var Drill = Packages.mindustry.world.blocks.production.Drill;
var GenericCrafter = Packages.mindustry.world.blocks.production.GenericCrafter;
var ConsumeItems = Packages.mindustry.world.consumers.ConsumeItems;
var ConsumeLiquidBase = Packages.mindustry.world.consumers.ConsumeLiquidBase;
var ConsumeLiquids = Packages.mindustry.world.consumers.ConsumeLiquids;
var Jval = Packages.arc.util.serialization.Jval;

var mod = Vars.mods.getMod("erekir-serpulo");
if (mod == null) {
    throw new Error("No se pudo localizar el mod erekir-serpulo.");
}

var configFile = mod.root.child("recipes.hjson");
if (!configFile.exists()) {
    throw new Error("No se encontró recipes.hjson en la carpeta del mod.");
}

var config = Jval.read(configFile.readString());

function getObjectKeys(value) {
    var keys = new Packages.arc.struct.Seq();
    var object = value.asObject();
    for (var index = 0; index < object.size; index++) {
        keys.add(object.keys[index]);
    }
    return keys;
}

function readLiquidStacks(entries) {
    var stacks = new Packages.arc.struct.Seq();
    var values = entries.asArray();

    for (var index = 0; index < values.size; index++) {
        var entry = values.get(index);
        var contentName = entry.get("liquid").asString();
        var amount = entry.get("amount").asFloat();
        var liquid = Vars.content.liquid(contentName);

        if (liquid == null) {
            throw new Error("Líquido desconocido '" + contentName + "' en la configuración.");
        }
        if (amount <= 0) {
            throw new Error("La cantidad de '" + contentName + "' debe ser mayor que cero.");
        }

        stacks.add(new LiquidStack(liquid, amount));
    }

    return stacks.toArray(LiquidStack);
}

function readItemStacks(entries) {
    var stacks = new Packages.arc.struct.Seq();
    var values = entries.asArray();

    for (var index = 0; index < values.size; index++) {
        var entry = values.get(index);
        var itemName = entry.get("item").asString();
        var amount = entry.get("amount").asInt();
        var item = Vars.content.item(itemName);

        if (item == null) {
            throw new Error("Ítem desconocido '" + itemName + "' en la configuración.");
        }
        if (amount <= 0) {
            throw new Error("La cantidad de '" + itemName + "' debe ser mayor que cero.");
        }

        stacks.add(new ItemStack(item, amount));
    }

    return stacks.toArray(ItemStack);
}

function getBlock(name) {
    var block = Vars.content.block(name);
    if (block == null) {
        throw new Error("No existe el bloque '" + name + "'.");
    }
    return block;
}

function applyBuildCosts() {
    var costs = config.get("buildCosts");
    if (costs == null || costs.isNull()) return;

    var names = getObjectKeys(costs);
    for (var index = 0; index < names.size; index++) {
        var name = names.get(index);
        getBlock(name).requirements = readItemStacks(costs.get(name));
    }
}

function applyProductionRecipes() {
    var recipes = config.get("production");
    if (recipes == null || recipes.isNull()) return;

    var names = getObjectKeys(recipes);
    for (var index = 0; index < names.size; index++) {
        var name = names.get(index);
        var block = getBlock(name);
        var recipe = recipes.get(name);

        if (!(block instanceof GenericCrafter)) {
            throw new Error("'" + name + "' no es una máquina de producción compatible.");
        }

        var inputs = recipe.get("inputs");
        if (inputs != null && !inputs.isNull()) {
            var oldInput = block.findConsumer(boolf(function(consumer) {
                return consumer instanceof ConsumeItems ||
                    consumer instanceof ConsumeLiquidBase ||
                    consumer instanceof ConsumeLiquids;
            }));
            while (oldInput != null) {
                block.removeConsumer(oldInput);
                oldInput = block.findConsumer(boolf(function(consumer) {
                    return consumer instanceof ConsumeItems ||
                        consumer instanceof ConsumeLiquidBase ||
                        consumer instanceof ConsumeLiquids;
                }));
            }

            var inputItems = inputs.get("items");
            if (inputItems != null && !inputItems.isNull()) {
                block.consumeItems(readItemStacks(inputItems));
            }

            var inputLiquids = inputs.get("liquids");
            if (inputLiquids != null && !inputLiquids.isNull()) {
                var liquidStacks = readLiquidStacks(inputLiquids);
                for (var liquidIndex = 0; liquidIndex < liquidStacks.length; liquidIndex++) {
                    block.consumeLiquid(liquidStacks[liquidIndex].liquid, liquidStacks[liquidIndex].amount);
                }
            }
        }

        var outputs = recipe.get("outputs");
        if (outputs != null && !outputs.isNull()) {
            var outputItems = outputs.get("items");
            var outputLiquids = outputs.get("liquids");

            if ((outputItems == null || outputItems.isNull()) &&
                (outputLiquids == null || outputLiquids.isNull())) {
                throw new Error("La receta de '" + name + "' necesita al menos una salida.");
            }

            block.outputItems = outputItems != null && !outputItems.isNull()
                ? readItemStacks(outputItems)
                : null;
            block.outputItem = block.outputItems != null && block.outputItems.length > 0
                ? block.outputItems[0]
                : null;
            block.outputLiquids = outputLiquids != null && !outputLiquids.isNull()
                ? readLiquidStacks(outputLiquids)
                : null;
            block.outputLiquid = block.outputLiquids != null && block.outputLiquids.length > 0
                ? block.outputLiquids[0]
                : null;

            if ((block.outputItems == null || block.outputItems.length == 0) &&
                (block.outputLiquids == null || block.outputLiquids.length == 0)) {
                throw new Error("La receta de '" + name + "' debe tener al menos una salida.");
            }
        }

        var craftTime = recipe.get("craftTime");
        if (craftTime != null && !craftTime.isNull()) {
            block.craftTime = craftTime.asFloat();
            if (block.craftTime <= 0) {
                throw new Error("El tiempo de fabricación de '" + name + "' debe ser mayor que cero.");
            }
        }
    }
}

function researchRequirements(sourceNode) {
    var itemMap = config.get("researchItemMap");
    var stacks = new Packages.arc.struct.Seq();

    for (var index = 0; index < sourceNode.requirements.length; index++) {
        var original = sourceNode.requirements[index];
        var itemName = original.item.name;

        if (itemMap != null && !itemMap.isNull()) {
            var mappedName = itemMap.get(itemName);
            if (mappedName != null && !mappedName.isNull()) {
                itemName = mappedName.asString();
            }
        }

        var item = Vars.content.item(itemName);
        if (item == null) {
            throw new Error("No se pudo adaptar el coste de investigación: '" + itemName + "'.");
        }
        stacks.add(new ItemStack(item, original.amount));
    }

    return stacks.toArray(ItemStack);
}

function cloneTechNode(sourceNode, parent) {
    if (sourceNode.content instanceof SectorPreset) {
        for (var sectorChild = 0; sectorChild < sourceNode.children.size; sectorChild++) {
            cloneTechNode(sourceNode.children.get(sectorChild), parent);
        }
        return;
    }

    var content = sourceNode.content;
    var originalTechNode = content.techNode;
    var cloned = new TechTree.TechNode(parent, content, researchRequirements(sourceNode));
    content.techNode = originalTechNode;
    cloned.planet = Planets.serpulo;

    for (var objectiveIndex = 0; objectiveIndex < sourceNode.objectives.size; objectiveIndex++) {
        var objective = sourceNode.objectives.get(objectiveIndex);
        var objectiveName = objective.getClass().getSimpleName();
        var requiresUnobtainableErekirItem = objectiveName == "Produce" &&
            objective.content instanceof Item &&
            Items.erekirOnlyItems.contains(objective.content);
        var alreadyRequired = false;
        if (objectiveName == "Research") {
            for (var existingIndex = 0; existingIndex < cloned.objectives.size; existingIndex++) {
                var existing = cloned.objectives.get(existingIndex);
                if (existing.getClass().getSimpleName() == "Research" &&
                    existing.content == objective.content) {
                    alreadyRequired = true;
                    break;
                }
            }
        }

        if ((objectiveName == "Research" && !alreadyRequired) ||
            (objectiveName == "Produce" && !requiresUnobtainableErekirItem)) {
            cloned.objectives.add(objective);
        }
    }

    for (var childIndex = 0; childIndex < sourceNode.children.size; childIndex++) {
        cloneTechNode(sourceNode.children.get(childIndex), cloned);
    }
}

function addErekirTreeToSerpulo() {
    var serpuloTree = Planets.serpulo.techTree;
    var erekirTree = Planets.erekir.techTree;

    if (serpuloTree == null || erekirTree == null) {
        throw new Error("No se encontraron las ramas tecnológicas de Serpulo y Erekir.");
    }

    cloneTechNode(erekirTree, serpuloTree);
}

function createResourceDrill(name, output, size, tier, drillTime, power, requirements, researchCost) {
    var drill = extend(Drill, name, {
        canMine: function(tile) {
            return tile != null && tile.floor() != null &&
                tile.floor().hasSurface() && !tile.block().isStatic();
        },
        getDrop: function(tile) {
            return output;
        }
    });

    drill.category = Category.production;
    drill.setupRequirements(Category.production, requirements);
    drill.researchCost = researchCost;
    drill.size = size;
    drill.tier = tier;
    drill.drillTime = drillTime;
    drill.itemCapacity = size * size * 5;
    drill.consumePower(power);
    return drill;
}

function addSerpuloResourceDrills() {
    var berylliumDrill = createResourceDrill(
        "serpulo-beryllium-extractor",
        Items.beryllium,
        2,
        3,
        180,
        0.3,
        ItemStack.with(Items.copper, 25, Items.graphite, 20),
        ItemStack.with(Items.copper, 100, Items.graphite, 60)
    );
    var tungstenDrill = createResourceDrill(
        "serpulo-tungsten-extractor",
        Items.tungsten,
        3,
        5,
        150,
        0.8,
        ItemStack.with(Items.titanium, 80, Items.silicon, 50, Items.graphite, 40),
        ItemStack.with(Items.titanium, 500, Items.silicon, 350, Items.graphite, 250)
    );

    var berylliumParent = TechTree.all.find(function(node) {
        return node.content == Blocks.plasmaBore && node.planet == Planets.serpulo;
    });
    var tungstenParent = TechTree.all.find(function(node) {
        return node.content == Blocks.largePlasmaBore && node.planet == Planets.serpulo;
    });

    if (berylliumParent == null || tungstenParent == null) {
        throw new Error("No se encontraron los nodos de perforación de Erekir en Serpulo.");
    }

    var berylliumNode = new TechTree.TechNode(berylliumParent, berylliumDrill, berylliumDrill.researchRequirements());
    berylliumNode.planet = Planets.serpulo;
    var tungstenNode = new TechTree.TechNode(tungstenParent, tungstenDrill, tungstenDrill.researchRequirements());
    tungstenNode.planet = Planets.serpulo;
}

function enableCreativeCrimesOnSerpulo() {
    var creativeCrimes = Vars.mods.getMod("creative-crimes");
    if (creativeCrimes == null || !creativeCrimes.enabled()) return;

    var source = null;
    var blocks = Vars.content.blocks();
    for (var index = 0; index < blocks.size; index++) {
        var block = blocks.get(index);
        if (block.minfo.mod != null &&
            block.minfo.mod.name == "creative-crimes" &&
            block.name.endsWith("infinite-item-source-erekir")) {
            source = block;
            break;
        }
    }

    if (source == null) {
        throw new Error("Creative Crimes está instalado, pero no se encontró su fuente infinita de Erekir.");
    }

    source.setupRequirements(source.category, ItemStack.with(Items.copper, 10, Items.lead, 10));
    var sourceNode = new TechTree.TechNode(Planets.serpulo.techTree, source, ItemStack.empty);
    sourceNode.planet = Planets.serpulo;
}

applyBuildCosts();
applyProductionRecipes();
addErekirTreeToSerpulo();
addSerpuloResourceDrills();
var creativeIntegrationChecked = false;
function initializeCreativeIntegration() {
    if (creativeIntegrationChecked) return;
    enableCreativeCrimesOnSerpulo();
    creativeIntegrationChecked = true;
}

Events.on(Packages.mindustry.game.EventType.ClientLoadEvent, cons(initializeCreativeIntegration));
Events.on(Packages.mindustry.game.EventType.WorldLoadEvent, cons(initializeCreativeIntegration));
