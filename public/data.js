'use strict';
/*
 * Parts list. CPUs and graphics cards are real models with typical reference specs;
 * boards, coolers, memory, drives, power supplies and cases are typical classes.
 * `score` is an approximate relative gaming performance figure
 * (GPU: RTX 4070 = 100, CPU: Ryzen 7 7800X3D = 100). Edit freely to add parts.
 */
(function (root) {
  /* model | cores | threads | peak watts | score | flags: c = cooler in box, i = basic graphics, gN = graphics score N */
  const CPU_LIST = {
    AM5: `
      AMD Ryzen 9 9950X3D2|16|32|250|116|i
      AMD Ryzen 9 9950X3D|16|32|230|115|i
      AMD Ryzen 9 9950X|16|32|230|95|i
      AMD Ryzen 9 9900X3D|12|24|162|108|i
      AMD Ryzen 9 9900X|12|24|162|93|i
      AMD Ryzen 7 9850X3D|8|16|162|119|i
      AMD Ryzen 7 9800X3D|8|16|162|115|i
      AMD Ryzen 7 9700X|8|16|88|92|i
      AMD Ryzen 5 9600X|6|12|88|88|i
      AMD Ryzen 5 9600|6|12|88|86|ci
      AMD Ryzen 5 9500F|6|12|88|84|c
      AMD Ryzen 7 8700G|8|16|88|76|c g27
      AMD Ryzen 7 8700F|8|16|88|74|c
      AMD Ryzen 5 8600G|6|12|88|68|c g23
      AMD Ryzen 5 8500G|6|12|88|66|c g15
      AMD Ryzen 5 8400F|6|12|88|66|c
      AMD Ryzen 3 8300G|4|8|88|55|c g14
      AMD Ryzen 9 7950X3D|16|32|162|100|i
      AMD Ryzen 9 7950X|16|32|230|89|i
      AMD Ryzen 9 7900X3D|12|24|162|97|i
      AMD Ryzen 9 7900X|12|24|230|87|i
      AMD Ryzen 9 7900|12|24|88|85|ci
      AMD Ryzen 7 7800X3D|8|16|120|100|i
      AMD Ryzen 7 7700X|8|16|142|86|i
      AMD Ryzen 7 7700|8|16|88|84|ci
      AMD Ryzen 5 7600X3D|6|12|88|92|i
      AMD Ryzen 5 7600X|6|12|142|83|i
      AMD Ryzen 5 7600|6|12|88|80|ci
      AMD Ryzen 5 7500F|6|12|88|78|c
      AMD Ryzen 5 7400F|6|12|88|72|c`,
    AM4: `
      AMD Ryzen 9 5950X|16|32|142|71|
      AMD Ryzen 9 5900XT|16|32|142|70|
      AMD Ryzen 9 5900X|12|24|142|70|
      AMD Ryzen 7 5800X3D|8|16|120|80|
      AMD Ryzen 7 5800XT|8|16|142|69|c
      AMD Ryzen 7 5800X|8|16|142|68|
      AMD Ryzen 7 5700X3D|8|16|105|76|
      AMD Ryzen 7 5700X|8|16|90|66|
      AMD Ryzen 7 5700G|8|16|88|62|c g15
      AMD Ryzen 7 5700|8|16|88|58|c
      AMD Ryzen 5 5600X3D|6|12|105|73|
      AMD Ryzen 5 5600X|6|12|88|64|c
      AMD Ryzen 5 5600|6|12|88|62|c
      AMD Ryzen 5 5600GT|6|12|88|56|c g13
      AMD Ryzen 5 5600G|6|12|88|55|c g13
      AMD Ryzen 5 5500X3D|6|12|105|68|
      AMD Ryzen 5 5500GT|6|12|88|55|c g13
      AMD Ryzen 5 5500|6|12|88|55|c
      AMD Ryzen 5 4600G|6|12|88|48|c g12
      AMD Ryzen 5 4500|6|12|88|47|c
      AMD Ryzen 3 4100|4|8|88|45|c
      AMD Ryzen 9 3950X|16|32|142|56|
      AMD Ryzen 9 3900X|12|24|142|55|c
      AMD Ryzen 7 3800X|8|16|142|54|c
      AMD Ryzen 7 3700X|8|16|88|53|c
      AMD Ryzen 5 3600X|6|12|88|51|c
      AMD Ryzen 5 3600|6|12|88|50|c
      AMD Ryzen 5 3500X|6|6|88|44|c
      AMD Ryzen 5 3400G|4|8|88|37|c g11
      AMD Ryzen 3 3300X|4|8|88|48|c
      AMD Ryzen 3 3200G|4|4|88|33|c g8
      AMD Ryzen 3 3100|4|8|88|40|c
      AMD Ryzen 7 2700X|8|16|142|44|c
      AMD Ryzen 5 2600|6|12|88|40|c
      AMD Ryzen 5 2400G|4|8|88|34|c g10
      AMD Ryzen 3 2200G|4|4|88|30|c g8
      AMD Athlon 3000G|2|4|35|22|c g4`,
    LGA1851: `
      Intel Core Ultra 9 285K|24|24|250|93|i
      Intel Core Ultra 7 270K Plus|24|24|250|96|i
      Intel Core Ultra 7 265K|20|20|250|89|i
      Intel Core Ultra 7 265KF|20|20|250|89|
      Intel Core Ultra 7 265F|20|20|182|86|c
      Intel Core Ultra 5 250K Plus|18|18|159|90|i
      Intel Core Ultra 5 250KF Plus|18|18|159|90|
      Intel Core Ultra 5 245K|14|14|159|82|i
      Intel Core Ultra 5 245KF|14|14|159|82|
      Intel Core Ultra 5 235|14|14|121|74|ci
      Intel Core Ultra 5 225|10|10|121|70|ci
      Intel Core Ultra 5 225F|10|10|121|70|c`,
    LGA1700: `
      Intel Core i9-14900K|24|32|253|100|i
      Intel Core i9-14900KF|24|32|253|100|
      Intel Core i7-14700K|20|28|253|96|i
      Intel Core i7-14700KF|20|28|253|96|
      Intel Core i7-14700F|20|28|219|90|c
      Intel Core i5-14600K|14|20|181|90|i
      Intel Core i5-14600KF|14|20|181|90|
      Intel Core i5-14500|14|20|154|76|ci
      Intel Core i5-14400|10|16|148|73|ci
      Intel Core i5-14400F|10|16|148|73|c
      Intel Core i3-14100|4|8|110|63|ci
      Intel Core i3-14100F|4|8|110|63|c
      Intel Core i9-13900K|24|32|253|98|i
      Intel Core i7-13700K|16|24|253|93|i
      Intel Core i7-13700F|16|24|219|88|c
      Intel Core i5-13600K|14|20|181|87|i
      Intel Core i5-13600KF|14|20|181|87|
      Intel Core i5-13500|14|20|154|74|ci
      Intel Core i5-13400|10|16|148|72|ci
      Intel Core i5-13400F|10|16|148|72|c
      Intel Core i3-13100|4|8|89|60|ci
      Intel Core i3-13100F|4|8|89|60|c
      Intel Core i9-12900K|16|24|241|86|i
      Intel Core i7-12700K|12|20|190|83|i
      Intel Core i7-12700F|12|20|180|80|c
      Intel Core i5-12600K|10|16|150|76|i
      Intel Core i5-12600KF|10|16|150|76|
      Intel Core i5-12400|6|12|117|68|ci
      Intel Core i5-12400F|6|12|117|68|c
      Intel Core i3-12100|4|8|89|58|ci
      Intel Core i3-12100F|4|8|89|58|c
      Intel Pentium Gold G7400|2|4|58|40|ci`,
    LGA1200: `
      Intel Core i9-11900K|8|16|250|68|i
      Intel Core i7-11700K|8|16|230|66|i
      Intel Core i5-11600K|6|12|200|63|i
      Intel Core i5-11400|6|12|150|58|ci
      Intel Core i5-11400F|6|12|150|58|c
      Intel Core i9-10900K|10|20|250|67|i
      Intel Core i7-10700K|8|16|220|63|i
      Intel Core i7-10700|8|16|180|60|ci
      Intel Core i5-10600K|6|12|182|57|i
      Intel Core i5-10400|6|12|130|53|ci
      Intel Core i5-10400F|6|12|130|53|c
      Intel Core i3-10105F|4|8|90|44|c
      Intel Core i3-10100F|4|8|90|43|c
      Intel Pentium Gold G6400|2|4|58|28|ci`,
    LGA1151: `
      Intel Core i9-9900K|8|16|180|63|i
      Intel Core i7-9700K|8|8|160|60|i
      Intel Core i5-9600K|6|6|130|50|i
      Intel Core i5-9400F|6|6|90|45|c
      Intel Core i3-9100F|4|4|80|36|c
      Intel Core i7-8700K|6|12|150|57|i
      Intel Core i7-8700|6|12|110|54|ci
      Intel Core i5-8400|6|6|90|43|ci
      Intel Core i3-8100|4|4|65|32|ci
      Intel Pentium Gold G5400|2|4|58|25|ci`,
  };
  const MEMORY = { AM5: ['DDR5'], AM4: ['DDR4'], LGA1851: ['DDR5'], LGA1700: ['DDR4', 'DDR5'], LGA1200: ['DDR4'], LGA1151: ['DDR4'] };

  /** "AMD Ryzen 5 5600G" -> "r5-5600g"; used in saved builds and share links. */
  const cpuId = (name) => name.toLowerCase()
    .replace(/^(amd|intel) /, '')
    .replace(/^ryzen (\d) /, 'r$1-')
    .replace(/^core ultra (\d) /, 'u$1-')
    .replace(/^core |^pentium gold /, '')
    .replace(/ /g, '-');

  const CPUS = Object.entries(CPU_LIST).flatMap(([socket, rows]) => rows.trim().split('\n').map((row) => {
    const [name, cores, threads, power, score, flags] = row.trim().split('|');
    const graphics = flags.match(/g(\d+)/);
    return {
      id: cpuId(name), name, socket, cores: Number(cores), threads: Number(threads),
      power: Number(power), score: Number(score),
      igpu: graphics ? Number(graphics[1]) : flags.includes('i') ? 5 : 0,
      stock: flags.startsWith('c'),
      memory: MEMORY[socket],
    };
  }));

  const board = (id, name, socket, chipset, memory, size, ramSlots, m2, sata) =>
    ({ id, name, socket, chipset, memory, size, ramSlots, m2, sata });

  const BOARDS = [
    board('a320m', 'A320 Micro-ATX (DDR4)', 'AM4', 'A320', 'DDR4', 'mATX', 2, 1, 4),
    board('b450m', 'B450 Micro-ATX (DDR4)', 'AM4', 'B450', 'DDR4', 'mATX', 4, 1, 4),
    board('x470', 'X470 ATX (DDR4)', 'AM4', 'X470', 'DDR4', 'ATX', 4, 2, 6),
    board('a520m', 'A520 Micro-ATX (DDR4)', 'AM4', 'A520', 'DDR4', 'mATX', 2, 1, 4),
    board('b550m', 'B550 Micro-ATX (DDR4)', 'AM4', 'B550', 'DDR4', 'mATX', 4, 2, 4),
    board('b550', 'B550 ATX (DDR4)', 'AM4', 'B550', 'DDR4', 'ATX', 4, 2, 6),
    board('b550i', 'B550 Mini-ITX (DDR4)', 'AM4', 'B550', 'DDR4', 'ITX', 2, 2, 4),
    board('x570', 'X570 ATX (DDR4)', 'AM4', 'X570', 'DDR4', 'ATX', 4, 2, 6),
    board('a620m', 'A620 Micro-ATX (DDR5)', 'AM5', 'A620', 'DDR5', 'mATX', 2, 1, 4),
    board('b650m', 'B650 Micro-ATX (DDR5)', 'AM5', 'B650', 'DDR5', 'mATX', 4, 2, 4),
    board('b650', 'B650 ATX (DDR5)', 'AM5', 'B650', 'DDR5', 'ATX', 4, 3, 4),
    board('b650i', 'B650 Mini-ITX (DDR5)', 'AM5', 'B650', 'DDR5', 'ITX', 2, 2, 2),
    board('x670', 'X670 ATX (DDR5)', 'AM5', 'X670', 'DDR5', 'ATX', 4, 4, 4),
    board('b840m', 'B840 Micro-ATX (DDR5)', 'AM5', 'B840', 'DDR5', 'mATX', 4, 2, 4),
    board('b850m', 'B850 Micro-ATX (DDR5)', 'AM5', 'B850', 'DDR5', 'mATX', 4, 2, 4),
    board('b850', 'B850 ATX (DDR5)', 'AM5', 'B850', 'DDR5', 'ATX', 4, 3, 4),
    board('x870', 'X870 ATX (DDR5)', 'AM5', 'X870', 'DDR5', 'ATX', 4, 4, 4),
    board('h310m', 'H310 Micro-ATX (DDR4)', 'LGA1151', 'H310', 'DDR4', 'mATX', 2, 1, 4),
    board('b360m', 'B360 Micro-ATX (DDR4)', 'LGA1151', 'B360', 'DDR4', 'mATX', 4, 1, 6),
    board('b365m', 'B365 Micro-ATX (DDR4)', 'LGA1151', 'B365', 'DDR4', 'mATX', 4, 1, 6),
    board('z390', 'Z390 ATX (DDR4)', 'LGA1151', 'Z390', 'DDR4', 'ATX', 4, 2, 6),
    board('h410m', 'H410 Micro-ATX (DDR4)', 'LGA1200', 'H410', 'DDR4', 'mATX', 2, 1, 4),
    board('b460m', 'B460 Micro-ATX (DDR4)', 'LGA1200', 'B460', 'DDR4', 'mATX', 4, 2, 6),
    board('h510m', 'H510 Micro-ATX (DDR4)', 'LGA1200', 'H510', 'DDR4', 'mATX', 2, 1, 4),
    board('b560m', 'B560 Micro-ATX (DDR4)', 'LGA1200', 'B560', 'DDR4', 'mATX', 4, 2, 6),
    board('z490', 'Z490 ATX (DDR4)', 'LGA1200', 'Z490', 'DDR4', 'ATX', 4, 2, 6),
    board('z590', 'Z590 ATX (DDR4)', 'LGA1200', 'Z590', 'DDR4', 'ATX', 4, 3, 6),
    board('h610m', 'H610 Micro-ATX (DDR4)', 'LGA1700', 'H610', 'DDR4', 'mATX', 2, 1, 4),
    board('h610m5', 'H610 Micro-ATX (DDR5)', 'LGA1700', 'H610', 'DDR5', 'mATX', 2, 1, 4),
    board('b660m', 'B660 Micro-ATX (DDR4)', 'LGA1700', 'B660', 'DDR4', 'mATX', 4, 2, 4),
    board('b760m', 'B760 Micro-ATX (DDR4)', 'LGA1700', 'B760', 'DDR4', 'mATX', 4, 2, 4),
    board('b760m5', 'B760 Micro-ATX (DDR5)', 'LGA1700', 'B760', 'DDR5', 'mATX', 4, 2, 4),
    board('b760d4', 'B760 ATX (DDR4)', 'LGA1700', 'B760', 'DDR4', 'ATX', 4, 3, 4),
    board('b760', 'B760 ATX (DDR5)', 'LGA1700', 'B760', 'DDR5', 'ATX', 4, 3, 4),
    board('b760i', 'B760 Mini-ITX (DDR5)', 'LGA1700', 'B760', 'DDR5', 'ITX', 2, 2, 4),
    board('z690', 'Z690 ATX (DDR5)', 'LGA1700', 'Z690', 'DDR5', 'ATX', 4, 3, 6),
    board('z790', 'Z790 ATX (DDR5)', 'LGA1700', 'Z790', 'DDR5', 'ATX', 4, 4, 6),
    board('h810m', 'H810 Micro-ATX (DDR5)', 'LGA1851', 'H810', 'DDR5', 'mATX', 2, 1, 4),
    board('b860m', 'B860 Micro-ATX (DDR5)', 'LGA1851', 'B860', 'DDR5', 'mATX', 4, 2, 4),
    board('b860', 'B860 ATX (DDR5)', 'LGA1851', 'B860', 'DDR5', 'ATX', 4, 3, 4),
    board('z890', 'Z890 ATX (DDR5)', 'LGA1851', 'Z890', 'DDR5', 'ATX', 4, 4, 4),
  ];

  const cooler = (id, name, rating, height, radiator = 0) => ({ id, name, rating, height, radiator });
  const COOLERS = [
    cooler('stock', 'Stock cooler (included with CPU)', 95, 70),
    cooler('low', 'Low-profile air cooler', 105, 67),
    cooler('tower', '120mm single-tower air cooler', 170, 155),
    cooler('dual', 'Dual-tower air cooler', 260, 158),
    cooler('aio240', '240mm liquid cooler (AIO)', 260, 55, 240),
    cooler('aio360', '360mm liquid cooler (AIO)', 320, 55, 360),
    cooler('aio120', '120mm liquid cooler (AIO)', 160, 55, 120),
    cooler('aio280', '280mm liquid cooler (AIO)', 290, 55, 280),
  ];

  const ram = (id, memory, size, sticks, speed) => ({
    id, memory, size, sticks, speed,
    name: `${size}GB (${sticks}×${size / sticks}GB) ${memory}-${speed}`,
  });
  const RAM = [
    ram('d4-8', 'DDR4', 8, 1, 3200),
    ram('d4-8d', 'DDR4', 8, 2, 2666),
    ram('d4-16s', 'DDR4', 16, 1, 3200),
    ram('d4-16', 'DDR4', 16, 2, 3200),
    ram('d4-16f', 'DDR4', 16, 2, 3600),
    ram('d4-32l', 'DDR4', 32, 2, 3200),
    ram('d4-32', 'DDR4', 32, 2, 3600),
    ram('d4-64', 'DDR4', 64, 4, 3200),
    ram('d5-8', 'DDR5', 8, 1, 5600),
    ram('d5-16s', 'DDR5', 16, 1, 5600),
    ram('d5-16', 'DDR5', 16, 2, 5600),
    ram('d5-32l', 'DDR5', 32, 2, 5600),
    ram('d5-32', 'DDR5', 32, 2, 6000),
    ram('d5-32f', 'DDR5', 32, 2, 6400),
    ram('d5-48', 'DDR5', 48, 2, 6000),
    ram('d5-64', 'DDR5', 64, 2, 6000),
    ram('d5-96', 'DDR5', 96, 4, 5600),
  ];

  // pin8: number of PCIe 8-pin cables needed. v12: also works with one native 12V-2x6 cable.
  const gpu = (id, name, vram, power, length, pin8, psu, score, v12 = false) =>
    ({ id, name, vram, power, length, pin8, psu, score, v12 });
  /* id, model, VRAM GB, watts, length mm, 8-pin cables, suggested PSU, score, native 12V-2x6 */
  const GPUS = [
    gpu('rtx5090', 'NVIDIA GeForce RTX 5090 32GB', 32, 575, 340, 4, 1000, 270, true),
    gpu('rtx5080', 'NVIDIA GeForce RTX 5080 16GB', 16, 360, 330, 3, 850, 188, true),
    gpu('rtx5070ti', 'NVIDIA GeForce RTX 5070 Ti 16GB', 16, 300, 305, 3, 750, 158, true),
    gpu('rtx5070', 'NVIDIA GeForce RTX 5070 12GB', 12, 250, 290, 2, 650, 122, true),
    gpu('rtx5060ti', 'NVIDIA GeForce RTX 5060 Ti 16GB', 16, 180, 260, 1, 600, 95),
    gpu('rtx5060ti8', 'NVIDIA GeForce RTX 5060 Ti 8GB', 8, 180, 250, 1, 600, 93),
    gpu('rtx5060', 'NVIDIA GeForce RTX 5060 8GB', 8, 145, 245, 1, 550, 80),
    gpu('rtx5050', 'NVIDIA GeForce RTX 5050 8GB', 8, 130, 230, 1, 550, 57),
    gpu('rtx4090', 'NVIDIA GeForce RTX 4090 24GB', 24, 450, 340, 3, 850, 218, true),
    gpu('rtx4080s', 'NVIDIA GeForce RTX 4080 Super 16GB', 16, 320, 320, 3, 750, 170, true),
    gpu('rtx4080', 'NVIDIA GeForce RTX 4080 16GB', 16, 320, 320, 3, 750, 167, true),
    gpu('rtx4070tis', 'NVIDIA GeForce RTX 4070 Ti Super 16GB', 16, 285, 305, 2, 700, 142, true),
    gpu('rtx4070ti', 'NVIDIA GeForce RTX 4070 Ti 12GB', 12, 285, 305, 2, 700, 128, true),
    gpu('rtx4070s', 'NVIDIA GeForce RTX 4070 Super 12GB', 12, 220, 290, 2, 650, 117, true),
    gpu('rtx4070', 'NVIDIA GeForce RTX 4070 12GB', 12, 200, 270, 2, 650, 100, true),
    gpu('rtx4060ti16', 'NVIDIA GeForce RTX 4060 Ti 16GB', 16, 165, 250, 1, 550, 81),
    gpu('rtx4060ti', 'NVIDIA GeForce RTX 4060 Ti 8GB', 8, 160, 250, 1, 550, 80),
    gpu('rtx4060', 'NVIDIA GeForce RTX 4060 8GB', 8, 115, 245, 1, 550, 66),
    gpu('rtx3090ti', 'NVIDIA GeForce RTX 3090 Ti 24GB', 24, 450, 330, 3, 850, 128, true),
    gpu('rtx3090', 'NVIDIA GeForce RTX 3090 24GB', 24, 350, 320, 2, 750, 119),
    gpu('rtx3080ti', 'NVIDIA GeForce RTX 3080 Ti 12GB', 12, 350, 300, 2, 750, 116),
    gpu('rtx3080-12', 'NVIDIA GeForce RTX 3080 12GB', 12, 350, 300, 3, 750, 110),
    gpu('rtx3080', 'NVIDIA GeForce RTX 3080 10GB', 10, 320, 300, 2, 750, 105),
    gpu('rtx3070ti', 'NVIDIA GeForce RTX 3070 Ti 8GB', 8, 290, 290, 2, 750, 89),
    gpu('rtx3070', 'NVIDIA GeForce RTX 3070 8GB', 8, 220, 270, 2, 650, 83),
    gpu('rtx3060ti', 'NVIDIA GeForce RTX 3060 Ti 8GB', 8, 200, 245, 1, 600, 74),
    gpu('rtx3060', 'NVIDIA GeForce RTX 3060 12GB', 12, 170, 245, 1, 550, 58),
    gpu('rtx3050', 'NVIDIA GeForce RTX 3050 8GB', 8, 130, 230, 1, 550, 42),
    gpu('rtx3050-6', 'NVIDIA GeForce RTX 3050 6GB', 6, 70, 200, 0, 300, 33),
    gpu('rtx2080ti', 'NVIDIA GeForce RTX 2080 Ti 11GB', 11, 250, 270, 2, 650, 90),
    gpu('rtx2080s', 'NVIDIA GeForce RTX 2080 Super 8GB', 8, 250, 270, 2, 650, 78),
    gpu('rtx2080', 'NVIDIA GeForce RTX 2080 8GB', 8, 215, 270, 2, 650, 73),
    gpu('rtx2070s', 'NVIDIA GeForce RTX 2070 Super 8GB', 8, 215, 270, 2, 650, 70),
    gpu('rtx2070', 'NVIDIA GeForce RTX 2070 8GB', 8, 175, 270, 1, 550, 62),
    gpu('rtx2060s', 'NVIDIA GeForce RTX 2060 Super 8GB', 8, 175, 270, 1, 550, 61),
    gpu('rtx2060', 'NVIDIA GeForce RTX 2060 6GB', 6, 160, 230, 1, 500, 54),
    gpu('gtx1660ti', 'NVIDIA GeForce GTX 1660 Ti 6GB', 6, 120, 230, 1, 450, 46),
    gpu('gtx1660s', 'NVIDIA GeForce GTX 1660 Super 6GB', 6, 125, 230, 1, 450, 45),
    gpu('gtx1660', 'NVIDIA GeForce GTX 1660 6GB', 6, 120, 230, 1, 450, 40),
    gpu('gtx1650s', 'NVIDIA GeForce GTX 1650 Super 4GB', 4, 100, 220, 1, 350, 39),
    gpu('gtx1650', 'NVIDIA GeForce GTX 1650 4GB', 4, 75, 200, 0, 300, 30),
    gpu('gtx1630', 'NVIDIA GeForce GTX 1630 4GB', 4, 75, 200, 0, 300, 17),
    gpu('gtx1080ti', 'NVIDIA GeForce GTX 1080 Ti 11GB', 11, 250, 270, 2, 600, 68),
    gpu('gtx1080', 'NVIDIA GeForce GTX 1080 8GB', 8, 180, 270, 1, 500, 53),
    gpu('gtx1070', 'NVIDIA GeForce GTX 1070 8GB', 8, 150, 270, 1, 500, 45),
    gpu('gtx1060', 'NVIDIA GeForce GTX 1060 6GB', 6, 120, 250, 1, 400, 34),
    gpu('gtx1050ti', 'NVIDIA GeForce GTX 1050 Ti 4GB', 4, 75, 200, 0, 300, 22),
    gpu('gt1030', 'NVIDIA GeForce GT 1030 2GB', 2, 30, 170, 0, 300, 7),

    gpu('rx9070xt', 'AMD Radeon RX 9070 XT 16GB', 16, 304, 320, 2, 750, 157),
    gpu('rx9070', 'AMD Radeon RX 9070 16GB', 16, 220, 300, 2, 650, 140),
    gpu('rx9070gre', 'AMD Radeon RX 9070 GRE 12GB', 12, 220, 290, 2, 650, 118),
    gpu('rx9060xt', 'AMD Radeon RX 9060 XT 16GB', 16, 160, 260, 1, 500, 95),
    gpu('rx9060xt8', 'AMD Radeon RX 9060 XT 8GB', 8, 150, 250, 1, 500, 92),
    gpu('rx9060', 'AMD Radeon RX 9060 8GB', 8, 132, 240, 1, 450, 80),
    gpu('rx7900xtx', 'AMD Radeon RX 7900 XTX 24GB', 24, 355, 320, 2, 800, 165),
    gpu('rx7900xt', 'AMD Radeon RX 7900 XT 20GB', 20, 315, 300, 2, 750, 143),
    gpu('rx7900gre', 'AMD Radeon RX 7900 GRE 16GB', 16, 260, 300, 2, 700, 125),
    gpu('rx7800xt', 'AMD Radeon RX 7800 XT 16GB', 16, 263, 290, 2, 700, 112),
    gpu('rx7700xt', 'AMD Radeon RX 7700 XT 12GB', 12, 245, 280, 2, 700, 91),
    gpu('rx7600xt', 'AMD Radeon RX 7600 XT 16GB', 16, 190, 250, 1, 600, 66),
    gpu('rx7600', 'AMD Radeon RX 7600 8GB', 8, 165, 240, 1, 550, 63),
    gpu('rx6950xt', 'AMD Radeon RX 6950 XT 16GB', 16, 335, 320, 2, 850, 132),
    gpu('rx6900xt', 'AMD Radeon RX 6900 XT 16GB', 16, 300, 270, 2, 850, 124),
    gpu('rx6800xt', 'AMD Radeon RX 6800 XT 16GB', 16, 300, 270, 2, 750, 115),
    gpu('rx6800', 'AMD Radeon RX 6800 16GB', 16, 250, 270, 2, 650, 100),
    gpu('rx6750xt', 'AMD Radeon RX 6750 XT 12GB', 12, 250, 270, 2, 650, 85),
    gpu('rx6700xt', 'AMD Radeon RX 6700 XT 12GB', 12, 230, 270, 2, 650, 80),
    gpu('rx6650xt', 'AMD Radeon RX 6650 XT 8GB', 8, 180, 240, 1, 500, 66),
    gpu('rx6600xt', 'AMD Radeon RX 6600 XT 8GB', 8, 160, 240, 1, 500, 63),
    gpu('rx6600', 'AMD Radeon RX 6600 8GB', 8, 132, 230, 1, 500, 55),
    gpu('rx6500xt', 'AMD Radeon RX 6500 XT 4GB', 4, 107, 200, 1, 400, 30),
    gpu('rx6400', 'AMD Radeon RX 6400 4GB', 4, 53, 170, 0, 350, 22),
    gpu('rx5700xt', 'AMD Radeon RX 5700 XT 8GB', 8, 225, 270, 2, 600, 68),
    gpu('rx5700', 'AMD Radeon RX 5700 8GB', 8, 180, 270, 2, 600, 60),
    gpu('rx5600xt', 'AMD Radeon RX 5600 XT 6GB', 6, 150, 250, 1, 550, 52),
    gpu('rx5500xt', 'AMD Radeon RX 5500 XT 8GB', 8, 130, 220, 1, 450, 37),
    gpu('rx580', 'AMD Radeon RX 580 8GB', 8, 185, 240, 1, 500, 31),
    gpu('rx570', 'AMD Radeon RX 570 4GB', 4, 150, 230, 1, 450, 26),

    gpu('b580', 'Intel Arc B580 12GB', 12, 190, 270, 1, 600, 69),
    gpu('b570', 'Intel Arc B570 10GB', 10, 150, 250, 1, 550, 58),
    gpu('a770', 'Intel Arc A770 16GB', 16, 225, 270, 2, 600, 62),
    gpu('a750', 'Intel Arc A750 8GB', 8, 225, 270, 2, 600, 57),
    gpu('a580', 'Intel Arc A580 8GB', 8, 185, 250, 2, 550, 45),
    gpu('a380', 'Intel Arc A380 6GB', 6, 75, 200, 0, 350, 22),
  ];

  /*
   * Particular cards: the same chip, but its own length, fan count and look.
   * Sizes are from the maker's spec sheet or a review. The id of the plain card
   * is kept first, so "rx6700xt-qick319" is an RX 6700 XT.
   * slots: thickness in expansion slots. look: colour scheme in style.css.
   * plug: '12v' for the small 12-pin or 12V-2x6 socket instead of 8-pin plugs.
   */
  const MAKERS = { XFX: 'xfx', ASUS: 'asus', MSI: 'msi', Gigabyte: 'gigabyte', Sapphire: 'sapphire', Zotac: 'zotac', NVIDIA: 'nvidia', AMD: 'amd', Intel: 'intel' };
  const card = (base, suffix, maker, line, length, fans, slots, look, extra = {}) => ({ base, suffix, maker, line, length, fans, slots, look, ...extra });
  const CARDS = [
    card('rtx5090', 'fe', 'NVIDIA', 'Founders Edition', 304, 2, 2, 'fe', { plug: '12v' }),
    card('rtx5080', 'fe', 'NVIDIA', 'Founders Edition', 304, 2, 2, 'fe', { plug: '12v' }),
    card('rtx5070', 'fe', 'NVIDIA', 'Founders Edition', 242, 2, 2, 'fe', { plug: '12v' }),
    card('rtx5070', 'prime', 'ASUS', 'Prime', 304, 3, 2.5, 'asus-prime'),
    card('rtx5070', 'ventus3x', 'MSI', 'Ventus 3X', 303, 3, 2.5, 'msi-ventus'),
    card('rtx5070', 'shadow2x', 'MSI', 'Shadow 2X', 231, 2, 2.5, 'msi-ventus'),
    card('rtx5070', 'eaglesff', 'Gigabyte', 'Eagle OC SFF', 290, 3, 2.5, 'gigabyte'),
    card('rtx4090', 'fe', 'NVIDIA', 'Founders Edition', 304, 2, 3, 'fe', { plug: '12v' }),
    card('rtx4080', 'fe', 'NVIDIA', 'Founders Edition', 310, 2, 3, 'fe', { plug: '12v' }),
    card('rtx4070s', 'fe', 'NVIDIA', 'Founders Edition', 244, 2, 2, 'fe', { plug: '12v' }),
    card('rtx4070', 'fe', 'NVIDIA', 'Founders Edition', 244, 2, 2, 'fe', { plug: '12v' }),
    card('rtx4060', 'dual', 'ASUS', 'Dual', 227, 2, 2.5, 'asus-dual'),
    card('rtx4060', 'dualv2', 'ASUS', 'Dual V2', 202, 2, 2, 'asus-dual'),
    card('rtx4060', 'twinedge', 'Zotac', 'Twin Edge', 221, 2, 2, 'zotac'),
    card('rtx4060', 'windforce', 'Gigabyte', 'Windforce', 192, 2, 2, 'gigabyte'),
    card('rtx4060', 'gamingx', 'MSI', 'Gaming X', 247, 2, 2, 'msi-gaming'),
    card('rtx3080', 'fe', 'NVIDIA', 'Founders Edition', 285, 2, 2, 'fe', { plug: '12v' }),
    card('rtx3070', 'fe', 'NVIDIA', 'Founders Edition', 242, 2, 2, 'fe', { plug: '12v' }),
    card('rtx3060ti', 'fe', 'NVIDIA', 'Founders Edition', 242, 2, 2, 'fe', { plug: '12v' }),
    card('rtx3060', 'ventus2x', 'MSI', 'Ventus 2X', 235, 2, 2, 'msi-ventus'),
    card('rtx3060', 'twinedge', 'Zotac', 'Twin Edge', 224, 2, 2, 'zotac'),
    card('rx9070xt', 'pulse', 'Sapphire', 'Pulse', 320, 3, 3, 'sapphire'),
    card('rx9070xt', 'swift', 'XFX', 'Swift', 325, 3, 3, 'xfx'),
    card('rx7900xtx', 'ref', 'AMD', 'reference', 287, 3, 2.5, 'amd-ref'),
    card('rx7900xt', 'ref', 'AMD', 'reference', 276, 3, 2.5, 'amd-ref'),
    card('rx7800xt', 'ref', 'AMD', 'reference', 267, 2, 2.5, 'amd-ref'),
    card('rx7600', 'ref', 'AMD', 'reference', 204, 2, 2, 'amd-ref'),
    card('rx6800xt', 'ref', 'AMD', 'reference', 267, 3, 2.5, 'amd-ref'),
    card('rx6700xt', 'qick319', 'XFX', 'Speedster QICK 319', 323, 3, 2.5, 'xfx'),
    card('rx6700xt', 'dual', 'ASUS', 'Dual', 295, 2, 2.7, 'asus-dual'),
    card('rx6700xt', 'ref', 'AMD', 'reference', 267, 2, 2, 'amd-ref'),
    card('b580', 'le', 'Intel', 'Limited Edition', 272, 2, 2, 'intel-le'),
    card('a770', 'le', 'Intel', 'Limited Edition', 267, 2, 2, 'intel-le'),
    card('a750', 'le', 'Intel', 'Limited Edition', 267, 2, 2, 'intel-le'),
  ];
  // Each card goes right after its plain chip in the list.
  for (const c of [...CARDS].reverse()) {
    const at = GPUS.findIndex((p) => p.id === c.base);
    if (at < 0) throw new Error(`unknown card ${c.base}`);
    const base = GPUS[at];
    const { suffix, maker, line, ...look } = c;
    GPUS.splice(at + 1, 0, { ...base, ...look, id: `${base.id}-${suffix}`, name: `${base.name} (${maker} ${line})`, maker, makerKey: MAKERS[maker], line, variant: true });
  }
  // A plain chip shows a typical partner card: longer cards carry more fans.
  for (const p of GPUS) {
    p.fans ??= p.length >= 280 ? 3 : p.length >= 200 ? 2 : 1;
    p.slots ??= p.power >= 300 ? 3 : p.power >= 180 ? 2.5 : 2;
  }

  const drive = (id, name, type, gen = 0) => ({ id, name, type, gen });
  const STORAGE = [
    drive('nvme250', '256GB NVMe SSD (PCIe 3.0)', 'm2', 3),
    drive('nvme500', '500GB NVMe SSD (PCIe 3.0)', 'm2', 3),
    drive('nvme500g4', '500GB NVMe SSD (PCIe 4.0)', 'm2', 4),
    drive('nvme1', '1TB NVMe SSD (PCIe 4.0)', 'm2', 4),
    drive('nvme2', '2TB NVMe SSD (PCIe 4.0)', 'm2', 4),
    drive('nvme4', '4TB NVMe SSD (PCIe 4.0)', 'm2', 4),
    drive('nvme5', '2TB NVMe SSD (PCIe 5.0)', 'm2', 5),
    drive('sata250', '240GB SATA SSD', 'sata'),
    drive('sata500', '500GB SATA SSD', 'sata'),
    drive('sata1', '1TB SATA SSD', 'sata'),
    drive('sata2', '2TB SATA SSD', 'sata'),
    drive('hdd1', '1TB hard drive (HDD)', 'hdd'),
    drive('hdd2', '2TB hard drive (HDD)', 'hdd'),
    drive('hdd4', '4TB hard drive (HDD)', 'hdd'),
    drive('hdd8', '8TB hard drive (HDD)', 'hdd'),
  ];

  const psu = (id, name, watts, pin8, v12 = false, form = 'ATX', rated = true) =>
    ({ id, name, watts, pin8, v12, form, rated });
  const PSUS = [
    psu('g500', '500W generic (no 80+ rating)', 500, 1, false, 'ATX', false),
    psu('b450', '450W 80+ Bronze', 450, 1),
    psu('b550', '550W 80+ Bronze', 550, 2),
    psu('b600', '600W 80+ Bronze', 600, 2),
    psu('b650', '650W 80+ Bronze', 650, 2),
    psu('b750', '750W 80+ Bronze', 750, 4),
    psu('g650', '650W 80+ Gold', 650, 4),
    psu('g750', '750W 80+ Gold', 750, 4),
    psu('a850', '850W 80+ Gold, ATX 3.1 (12V-2x6)', 850, 4, true),
    psu('a1000', '1000W 80+ Gold, ATX 3.1 (12V-2x6)', 1000, 4, true),
    psu('p1200', '1200W 80+ Platinum, ATX 3.1 (12V-2x6)', 1200, 6, true),
    psu('g550', '550W 80+ Gold', 550, 2),
    psu('a750', '750W 80+ Gold, ATX 3.1 (12V-2x6)', 750, 4, true),
    psu('p1600', '1600W 80+ Titanium, ATX 3.1 (12V-2x6)', 1600, 8, true),
    psu('sfx650', '650W SFX 80+ Gold', 650, 2, false, 'SFX'),
    psu('sfx850', '850W SFX 80+ Gold (12V-2x6)', 850, 3, true, 'SFX'),
  ];

  const pcCase = (id, name, boards, gpuMax, coolerMax, radiator, psuForms) =>
    ({ id, name, boards, gpuMax, coolerMax, radiator, psuForms });
  const CASES = [
    pcCase('itx', 'Compact Mini-ITX case', ['ITX'], 320, 70, 0, ['SFX']),
    pcCase('matx', 'Compact Micro-ATX case', ['ITX', 'mATX'], 300, 155, 240, ['ATX', 'SFX']),
    pcCase('budget', 'Budget mid-tower case', ['ITX', 'mATX', 'ATX'], 320, 160, 240, ['ATX', 'SFX']),
    pcCase('airflow', 'Airflow mid-tower case', ['ITX', 'mATX', 'ATX'], 380, 175, 360, ['ATX', 'SFX']),
    pcCase('full', 'Full-tower case', ['ITX', 'mATX', 'ATX'], 450, 185, 420, ['ATX', 'SFX']),
  ];

  const PRESETS = [
    { id: 'budget', build: { cpu: 'r5-5600', cooler: 'stock', board: 'b550m', ram: 'd4-16', gpu: 'rx6600', storage: ['nvme1'], psu: 'b550', case: 'budget' } },
    { id: 'mid', build: { cpu: 'r5-7600', cooler: 'tower', board: 'b650m', ram: 'd5-32', gpu: 'rtx5070', storage: ['nvme1'], psu: 'g650', case: 'airflow' } },
    { id: 'high', build: { cpu: 'r7-9800x3d', cooler: 'aio360', board: 'x870', ram: 'd5-32', gpu: 'rtx5080', storage: ['nvme2'], psu: 'a1000', case: 'airflow' } },
  ];

  const DATA = {
    parts: { cpu: CPUS, cooler: COOLERS, board: BOARDS, ram: RAM, gpu: GPUS, storage: STORAGE, psu: PSUS, case: CASES },
    presets: PRESETS,
    gpuMakers: { '1682': 'XFX', '1043': 'ASUS', '1462': 'MSI', '1458': 'Gigabyte', '1DA2': 'Sapphire', '19DA': 'Zotac', '10DE': 'NVIDIA', '1002': 'AMD', '8086': 'Intel' },
  };
  if (typeof module === 'object') module.exports = DATA;
  else root.DATA = DATA;
})(this);
