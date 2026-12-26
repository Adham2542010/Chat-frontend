import React, { useState, useMemo, useEffect, memo, useCallback, useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Check, Search, X, Shuffle, Save, Lock } from 'lucide-react';
import { toAbsoluteUrl, getDecorationUrl, loadedDecorationCache } from '@/services/api';

const loadedCache = loadedDecorationCache;

// All decoration IDs from the decorations folder
const ALL_DECORATION_IDS = [
  '28_years_later', 'aespa_fanlight', 'afternoon_breeze', 'aim_for_love', 'air', 'airona_fireworks',
  'akuma', 'all_might', 'angel', 'angela_avatar', 'angry', 'angry_pink', 'angry_yellow', 'arcane_sigil',
  'armamenter', 'astral_aura', 'astronaut_helmet', 'atsus_mask', 'aurora', 'autumns_arbor',
  'autumns_arbor_aurora', 'autumn_crown', 'autumn_foliage', 'a_duck', 'a_hint_of_clove', 'a_real_fungi',
  'baby_displacer_beast', 'bad_guys_2', 'baker_bear', 'balance', 'ballerina', 'bandit_mask', 'batarang',
  'beach_hat', 'beamchop', 'berry_bunny', 'bf_soldier_helmet', 'big_dill_chain', 'bing_bong', 'black_hole',
  'black_mana', 'black_phone_2', 'blade_storm', 'blanket_green', 'blanket_orange', 'blanket_pink',
  'blanket_purple', 'bloodthirsty', 'bloodthirsty_gold', 'bloodthirsty_green', 'bloomling', 'blossomburst',
  'blueberry_jam', 'blue_futuristic_ui', 'blue_gyroscope', 'blue_hyper_helmet', 'blue_mana',
  'blue_shine_helmet', 'blue_smoke', 'bonsai', 'bowler_hat', 'box_blue_yellow', 'box_green_red',
  'box_red_white', 'box_red_white_blue', 'box_white_blue', 'brass_beats', 'bread_doggy', 'bubble',
  'bubble_tea', 'buffering', 'bunny', 'bunny_zzzs', 'bush_camper', 'butterflies', 'cab_monster',
  'call_of_duty_mobile', 'cameraman_glitch', 'cammy', 'candlelight', 'candlelight_crimson',
  'candlelight_dark', 'cannon_fire', 'cattiva', 'cat_1', 'cat_2', 'cat_3', 'cat_4', 'cat_ears',
  'cat_ears_blue', 'cat_ears_green', 'cat_ears_purple', 'cat_ears_yellow', 'cat_ear_headset',
  'cat_onesie', 'cat_onesie_black', 'cat_onesie_pink', 'champions_tactibear', 'chewbert',
  'chicken_nugget', 'chillet', 'chomp_chomp', 'chromawave', 'chrysanthemums_morning',
  'chrysanthemums_twilight', 'chuck', 'chun_li', 'city_walls', 'clicker', 'clyde_invaders',
  'confetti_festive', 'confetti_fire', 'confetti_ice', 'confetti_mint', 'confetti_star',
  'confetti_vaporwave', 'constellations', 'copium', 'cosy_deer', 'cottage_home', 'cow_glider',
  'cozy_cat', 'cozy_headphones', 'cozy_post_it', 'cozy_post_it_festive', 'crossbones',
  'crystal_ball_blue', 'crystal_ball_purple', 'crystal_elk', 'curious_bb_8', 'cybernetic',
  'cyber_katana', 'cypher_neural_theft', 'dancing_fairies', 'dandelion_duo', 'daredevil',
  'dart_monkey', 'deaths_edge', 'defensive_shield', 'depresso', 'descendant', 'devil', 'dewdrop',
  'dice_azure', 'dice_violet', 'digital_sunrise', 'dismay', 'dismay_green', 'dismay_pink',
  'dismay_purple', 'dismay_yellow', 'disxcore_headset', 'dog_1', 'dog_2', 'dog_3', 'donut',
  'donut_bear', 'donut_cat', 'donut_cow', 'doodlezard', 'doodling', 'dragons_smile', 'dragon_balls',
  'dream_dive_stars', 'dusk_and_dawn', 'earth', 'echo_4', 'egg', 'eldritch_ring', 'emma_frost',
  'endeavor', 'espn', 'exoborne', 'eye_of_prophesy', 'e_d_hacker', 'faces_of_the_moon',
  'face_of_corruption', 'fairy_sprites', 'fairy_sprites_blue', 'fairy_sprites_pink', 'fall_leaves',
  'fall_leaves_scarlet', 'fall_leaves_woodland', 'fan_flourish', 'fc_26_icon', 'feeling_cute',
  'feelin_awe', 'feelin_nervous', 'feelin_panic', 'feelin_scrumptious', 'finger_gun', 'fire',
  'firecrackers', 'fireflies', 'fishbones', 'flame_chompers', 'flaming_sword', 'floral_harmony',
  'floral_harmony_sunburst', 'flower_clouds', 'flux_alchemy', 'forest', 'forest_frolic',
  'fortnite_boogie_bomb', 'fox_hat', 'fox_hat_chestnut', 'fox_hat_snow', 'frag_out',
  'freezer_bunny_lovebug', 'freshly_picked', 'fresh_pine', 'fresh_pine_cinnamon', 'fresh_pine_ribbon',
  'fried_egg', 'friend_of_dex', 'frog_1', 'frog_3', 'frog_angry', 'frog_derpy', 'frog_hat',
  'fuchsia_agent', 'gallica', 'gary_the_snail', 'gawblehop', 'gelatinous_cube_blue',
  'gelatinous_cube_green', 'ggez', 'ghosts', 'git_gud', 'glitch', 'glop', 'glorio', 'glowing_runes',
  'goblin_stinkums', 'golden_hex', 'gold_laurel_wreath', 'gomah', 'gone_fishin', 'good_ol_pepper',
  'got_xenoglossy', 'grass_toucher', 'graveyard_cat', 'greenhouse_cat', 'green_fried_egg',
  'green_futuristic_ui', 'green_gyroscope', 'green_headset', 'green_hyper_helmet', 'green_mana',
  'green_shine_helmet', 'green_smoke', 'group_hug', 'guile', 'g_toilet', 'hackclaw', 'hailey',
  'hammy', 'hammy_blue', 'hammy_green', 'hammy_pink', 'hank_hill', 'happy_harvest', 'hawks',
  'head_in_the_clouds', 'head_in_the_clouds_sunset', 'heartbloom', 'heartbloom_blue',
  'heartbloom_green', 'heartbloom_purple', 'heartbloom_yellow', 'heartstrings_blue',
  'heartstrings_red', 'heart_to_heart', 'helmsman', 'hex_lights', 'hex_tiles', 'hologram_dragon',
  'honeyblossom', 'hood_crimson', 'hood_dark', 'hoppy_boi', 'hoppy_day', 'hot_shot',
  'how_to_train_your_dragon', 'hugh_the_rainbow', 'human_torch', 'ice_cream_frog', 'ice_cube',
  'icicle_gleaming', 'icicle_snowing', 'imagination', 'implant', 'im_a_clown', 'im_dancin',
  'infinite_swirl', 'invisible_woman', 'inzoi_psycat', 'in_love', 'in_love_blue', 'in_love_green',
  'in_tears', 'in_tears_green', 'in_tears_pink', 'in_tears_purple', 'in_tears_yellow',
  'izuku_midoriya', 'i_love_repo', 'jack_o_lantern', 'jean_grey_phoenix', 'jeff_the_land_shark',
  'jelly_bear', 'jet_ring', 'jingasa', 'joystick', 'juggernaut_astro', 'jurassic_world_rebirth',
  'juri', 'kabuto', 'katsuki_bakugo', 'ken', 'khazan', 'kitsune', 'ki_energy', 'ki_energy_blue',
  'ki_energy_cyan', 'ki_energy_fuchsia', 'ki_energy_green', 'koi_pond', 'kom', 'lamball',
  'lava_blobs', 'lava_blobs_blue', 'lava_blobs_pink', 'lava_blobs_slime', 'lightning',
  'lightsabers_blue_and_red', 'lightsabers_green_and_red', 'lights_camera_action_orange',
  'lights_camera_action_teal', 'liquid_moon', 'lofi_girl_outfit', 'loot_lightshow', 'los_santos',
  'lotus_flower', 'lover_girl_autumn', 'lovestruck', 'lucky_envelopes', 'luminescent_lotus',
  'lunar_flowers', 'lunar_lanterns', 'luna_moths', 'm3gan_2_0', 'mad_moxxi', 'magical_girl',
  'magical_potion', 'magical_wand_green', 'magical_wand_purple', 'magic_mists', 'magic_portal_blue',
  'magic_portal_purple', 'malefic_crown', 'mallow_jump', 'marvel_snap_venom', 'mecha_break',
  'mech_flora', 'mermaid_serenade', 'midnight_sorceress', 'millennium_falcon_hyperdrive', 'minions',
  'mini_goku', 'mini_piccolo', 'mini_supreme_kai', 'mini_vegeta', 'mirage', 'mirage_nightshade',
  'mirage_twilight', 'mirage_void', 'mischievous_kitties', 'mischievous_kitties_blue',
  'mischievous_kitties_hearts', 'mission_impossible', 'mister_fantastic', 'mochi_bunny_blue',
  'mochi_bunny_pink', 'mokoko', 'moomoo_hood', 'mooncaps_blue', 'mooncaps_pink', 'moonlit_charms',
  'morning_coffee', 'mr_m', 'musclebob', 'mushcaps', 'mushroom_1', 'mushroom_2', 'mushroom_3',
  'mushroom_4', 'm_bison', 'nba_2k26', 'neon_cat_hoodie', 'neon_cat_hoodie_black',
  'neon_cat_hoodie_blue', 'neon_cat_hoodie_pink', 'neon_decora_hair', 'neon_nibbles',
  'neon_spike_choker', 'neon_spike_choker_black', 'new_year_2024', 'new_year_2025',
  'next_turn_button', 'nibbles', 'nom_kitty', 'oasis', 'ochaco_uraraka', 'omens_cowl', 'oni_mask',
  'open_beta', 'owlbear_cub', 'owlbear_cub_snowy', 'o_n_i', 'palia', 'pal_sphere', 'pancakes',
  'panzy', 'pathojen', 'patrick_star', 'phoenix', 'pink_futuristic_ui', 'pink_gyroscope',
  'pink_headset', 'pink_hyper_helmet', 'pink_shine_helmet', 'pink_smoke', 'pipedream',
  'pirate_captain', 'playful_lofi_cat', 'polar_bear_hat', 'pondering_portal', 'port_of_soul',
  'powered_by_shimmer', 'press_f_black', 'press_f_white', 'pumpkin_spice', 'questionable',
  'r2_d2_on_tatooine', 'r6_siege_x_avatar', 'radiating_energy', 'radiating_energy_blue',
  'radiating_energy_yellow', 'rage', 'rage_blue', 'rage_green', 'rage_purple', 'rage_red',
  'rainy_canopy', 'rainy_mood', 'ramen_bowl', 'ramen_bowl_toppings', 'rawr_xd', 'rec_room_lightning',
  'red_lantern', 'red_mana', 'reynas_leer', 'rift_butterfly', 'ring_of_roses_blue',
  'ring_of_roses_red', 'rocket_puncher', 'rose_bearer_blue', 'rose_bearer_pink', 'ruby_hearts',
  'rumbling', 'ryu', 'sakura', 'sakura_city', 'sakura_gyoiko', 'sakura_ink', 'sakura_pink',
  'sakura_scholar', 'sakura_ukon', 'sakura_warrior', 'sandy_cheeks', 'santa_cat_ears', 'saw',
  'scallywag', 'scout', 'selyne', 'shadow', 'shenron', 'shield_potion', 'shield_saw', 'shocked',
  'shocked_green', 'shocked_yellow', 'shoto_todoroki', 'shower_stroll', 'shroomling',
  'shroomling_blue', 'shroomling_brown', 'shroomling_pink', 'shroomling_purple', 'shurikens_mask',
  'shy', 'shy_in_love', 'signal_from_tau_ceti', 'silver_surfer', 'sippy_juice', 'skate',
  'skibidi_toilet', 'skully_charms', 'skull_medallion', 'sleepy_bee', 'sleepy_chilledcow',
  'slither_n_snack', 'slurp_barrel', 'snakes_hug', 'snowdrops', 'snowfall', 'snowglobe',
  'snowglobe_blue', 'snowglobe_green', 'snowglobe_pink', 'snowglobe_wood', 'solar_orbit',
  'soul_leaving_body', 'soul_leaving_body_blue', 'space_battle', 'speakerwoman',
  'spirit_blossom_karma', 'spirit_blossom_morgana', 'spirit_blossom_springs',
  'spirit_blossom_springs_ahri', 'spirit_blossom_springs_sett', 'spirit_blossom_zed',
  'spirit_embers', 'split', 'spongebob', 'spooky_cat_ears', 'spooky_cat_ears_midnight',
  'sproutling', 'stardust', 'starlight_revolver', 'starlight_tiara', 'starlight_whales',
  'starry_eyed', 'starry_eyed_green', 'starry_eyed_pink', 'steampunk_cat_ears', 'stinkums',
  'strawberry_vine', 'straw_hat', 'street_fighter_6_battle_field', 'string_lights',
  'string_lights_aurora', 'string_lights_dusk', 'string_lights_ember', 'string_lights_mix',
  'study_session', 'sunflowers', 'supercell', 'supply_llama', 'sushi_roll', 'sweat_drops',
  'sweat_drops_cyan', 'sweat_drops_pink', 'sweet_tooth', 'tactibear_flex', 'teacup_blue',
  'teacup_orange', 'teacup_pink', 'teacup_red', 'terrain_tiles', 'terrarium', 'tga_controller',
  'the_anomaly', 'the_atlas_gauntlets', 'the_conjuring_last_rites', 'the_entity',
  'the_fantastic_four', 'the_final_peel', 'the_hexcore', 'the_mark', 'the_monster_you_created',
  'the_petal_pack', 'the_thing', 'thps_half_pipe', 'timekeepers_clock', 'toast', 'toilet_lid',
  'tomura_shigaraki', 'torgal_puppy', 'touch_grass', 'towerborne_play', 'trash', 'treasure_and_key',
  'treat_ghost', 'treat_pumpkin', 'treat_skull', 'treat_spider', 'trick_ghost', 'trick_pumpkin',
  'trick_skull', 'trick_spider', 'tv_woman', 'ufo', 'ultron', 'unicorn', 'uwu_xp',
  'valorant_champions_2024', 'valorant_summer_kickoff', 'victory_crown', 'viper_poison_cloud',
  'wallach_spaceport', 'warframe_clem', 'warp_helmet', 'water', 'wendys_x_wednesday', 'white_mana',
  'wingmans_got_it', 'wingman_boba', 'winkle', 'witch_hat_midnight', 'witch_hat_plum',
  'wizards_staff', 'wizard_hat_blue', 'wizard_hat_purple', 'wolf_morph', 'woolgathering',
  'yoda_on_dagobah', 'yoru_dimensional_drift', 'yunara', 'zombie_food', 'zombie_food_purple'
];


// Categories with decoration IDs
const CATEGORIES = {
  'Featured': [
    'im_a_clown', 'mokoko', 'victory_crown', 'warp_helmet', 'batarang', 'rift_butterfly',
    'new_year_2025', 'santa_cat_ears', 'snowfall', 'jeff_the_land_shark', 'heart_to_heart',
    'tga_controller', 'los_santos', 'street_fighter_6_battle_field', 'wolf_morph', 'hailey'
  ],
  'Anime & Manga': [
    'all_might', 'izuku_midoriya', 'katsuki_bakugo', 'shoto_todoroki', 'ochaco_uraraka',
    'tomura_shigaraki', 'endeavor', 'hawks', 'ki_energy', 'ki_energy_blue', 'ki_energy_cyan',
    'ki_energy_fuchsia', 'ki_energy_green', 'dragon_balls', 'shenron', 'mini_goku', 'mini_piccolo',
    'mini_supreme_kai', 'mini_vegeta', 'rumbling'
  ],
  'Gaming': [
    'fortnite_boogie_bomb', 'bush_camper', 'shield_potion', 'supply_llama', 'slurp_barrel',
    'call_of_duty_mobile', 'bf_soldier_helmet', 'los_santos', 'palia', 'pal_sphere', 'cattiva',
    'lamball', 'chillet', 'depresso', 'selyne', 'mokoko', 'mecha_break', 'khazan', 'exoborne',
    'towerborne_play', 'supercell', 'warframe_clem', 'dart_monkey', 'nba_2k26', 'fc_26_icon',
    'thps_half_pipe', 'rec_room_lightning', 'next_turn_button', 'ggez', 'git_gud', 'loot_lightshow'
  ],
  'Movies & TV': [
    '28_years_later', 'bad_guys_2', 'black_phone_2', 'how_to_train_your_dragon', 'm3gan_2_0',
    'jurassic_world_rebirth', 'mission_impossible', 'the_conjuring_last_rites', 'saw',
    'minions', 'hank_hill', 'spongebob', 'patrick_star', 'gary_the_snail', 'sandy_cheeks',
    'musclebob', 'imagination', 'flower_clouds', 'bing_bong', 'skibidi_toilet', 'g_toilet',
    'tv_woman', 'speakerwoman', 'cameraman_glitch', 'toilet_lid'
  ],
  'Star Wars': [
    'lightsabers_blue_and_red', 'lightsabers_green_and_red', 'millennium_falcon_hyperdrive',
    'r2_d2_on_tatooine', 'yoda_on_dagobah', 'curious_bb_8', 'space_battle'
  ],
  'Marvel & DC': [
    'batarang', 'emma_frost', 'jean_grey_phoenix', 'human_torch', 'invisible_woman',
    'mister_fantastic', 'the_thing', 'the_fantastic_four', 'silver_surfer', 'ultron',
    'jeff_the_land_shark', 'marvel_snap_venom', 'daredevil', 'juggernaut_astro'
  ],
  'Street Fighter': [
    'ryu', 'chun_li', 'ken', 'akuma', 'cammy', 'guile', 'juri', 'm_bison',
    'street_fighter_6_battle_field'
  ],
  'Valorant': [
    'valorant_champions_2024', 'valorant_summer_kickoff', 'yoru_dimensional_drift',
    'viper_poison_cloud', 'cypher_neural_theft', 'a_hint_of_clove', 'omens_cowl',
    'reynas_leer', 'frag_out', 'blade_storm', 'fuchsia_agent'
  ],
  'League of Legends': [
    'spirit_blossom_karma', 'spirit_blossom_morgana', 'spirit_blossom_springs',
    'spirit_blossom_springs_ahri', 'spirit_blossom_springs_sett', 'spirit_blossom_zed'
  ],
  'Arcane': [
    'the_anomaly', 'the_mark', 'the_monster_you_created', 'the_atlas_gauntlets',
    'flame_chompers', 'fishbones', 'the_hexcore', 'powered_by_shimmer'
  ],
  'K-Pop': ['aespa_fanlight'],
  'Lofi & Chill': [
    'lofi_girl_outfit', 'playful_lofi_cat', 'sleepy_chilledcow', 'study_session', 'group_hug',
    'cozy_post_it', 'cozy_post_it_festive', 'chromawave', 'cozy_cat', 'oasis', 'rainy_mood',
    'cozy_headphones', 'doodling', 'afternoon_breeze', 'morning_coffee'
  ],
  'Kawaii': [
    'cat_ear_headset', 'bubble_tea', 'bunny_zzzs', 'sproutling', 'bloomling', 'neon_nibbles',
    'uwu_xp', 'hex_lights', 'mochi_bunny_blue', 'mochi_bunny_pink', 'nom_kitty', 'nibbles',
    'feeling_cute', 'shy', 'shy_in_love', 'berry_bunny', 'hoppy_boi', 'hoppy_day'
  ],
  'Emotions': [
    'angry', 'angry_pink', 'angry_yellow', 'dismay', 'dismay_green', 'dismay_pink',
    'dismay_purple', 'dismay_yellow', 'in_tears', 'in_tears_green', 'in_tears_pink',
    'in_tears_purple', 'in_tears_yellow', 'in_love', 'in_love_blue', 'in_love_green',
    'shocked', 'shocked_green', 'shocked_yellow', 'rage', 'rage_blue', 'rage_green',
    'rage_purple', 'rage_red', 'starry_eyed', 'starry_eyed_green', 'starry_eyed_pink',
    'soul_leaving_body', 'soul_leaving_body_blue', 'sweat_drops', 'sweat_drops_cyan',
    'sweat_drops_pink', 'feelin_awe', 'feelin_panic', 'feelin_nervous', 'feelin_scrumptious',
    'copium', 'questionable', 'lovestruck', 'heartbloom', 'heartbloom_blue', 'heartbloom_green',
    'heartbloom_purple', 'heartbloom_yellow'
  ],
  'Fantasy': [
    'magic_portal_purple', 'magic_portal_blue', 'fairy_sprites', 'fairy_sprites_blue',
    'fairy_sprites_pink', 'crystal_ball_purple', 'crystal_ball_blue', 'wizard_hat_purple',
    'wizard_hat_blue', 'magical_wand_purple', 'magical_wand_green', 'cottage_home',
    'flaming_sword', 'magical_potion', 'wizards_staff', 'glowing_runes', 'defensive_shield',
    'skull_medallion', 'treasure_and_key', 'kitsune', 'unicorn', 'phoenix', 'dancing_fairies',
    'crystal_elk', 'mermaid_serenade', 'magical_girl', 'magic_mists', 'pondering_portal'
  ],
  'Dark Fantasy': [
    'midnight_sorceress', 'malefic_crown', 'deaths_edge', 'spirit_embers', 'eldritch_ring',
    'arcane_sigil', 'face_of_corruption', 'bloodthirsty', 'bloodthirsty_gold', 'bloodthirsty_green',
    'hood_dark', 'hood_crimson', 'devil', 'the_entity', 'clicker'
  ],
  'D&D': [
    'dice_violet', 'dice_azure', 'gelatinous_cube_green', 'gelatinous_cube_blue',
    'owlbear_cub', 'owlbear_cub_snowy', 'baby_displacer_beast'
  ],
  'Cats': [
    'cat_ears', 'cat_ears_blue', 'cat_ears_green', 'cat_ears_purple', 'cat_ears_yellow',
    'cat_onesie', 'cat_onesie_black', 'cat_onesie_pink', 'cat_1', 'cat_2', 'cat_3', 'cat_4',
    'neon_cat_hoodie', 'neon_cat_hoodie_black', 'neon_cat_hoodie_blue', 'neon_cat_hoodie_pink',
    'mischievous_kitties', 'mischievous_kitties_blue', 'mischievous_kitties_hearts',
    'graveyard_cat', 'greenhouse_cat', 'inzoi_psycat'
  ],
  'Animals': [
    'bunny', 'a_duck', 'dog_1', 'dog_2', 'dog_3', 'frog_1', 'frog_3', 'frog_angry', 'frog_derpy',
    'frog_hat', 'ice_cream_frog', 'fox_hat', 'fox_hat_chestnut', 'fox_hat_snow', 'polar_bear_hat',
    'cow_glider', 'moomoo_hood', 'torgal_puppy', 'cosy_deer', 'sleepy_bee', 'luna_moths',
    'fireflies', 'butterflies', 'hammy', 'hammy_blue', 'hammy_green', 'hammy_pink'
  ],
  'Food & Drinks': [
    'donut', 'donut_bear', 'donut_cat', 'donut_cow', 'pancakes', 'blueberry_jam', 'toast',
    'fried_egg', 'green_fried_egg', 'egg', 'ramen_bowl', 'ramen_bowl_toppings', 'sushi_roll',
    'chicken_nugget', 'bubble_tea', 'sippy_juice', 'sweet_tooth', 'jelly_bear', 'bread_doggy',
    'baker_bear', 'freshly_picked'
  ],
  'Nature': [
    'sakura', 'sakura_pink', 'sakura_ukon', 'sakura_gyoiko', 'sakura_city', 'sunflowers',
    'bonsai', 'forest', 'forest_frolic', 'terrarium', 'dewdrop', 'rainy_canopy', 'snowdrops',
    'luminescent_lotus', 'lotus_flower', 'lunar_flowers', 'blossomburst', 'gallica'
  ],
  'Space': [
    'stardust', 'black_hole', 'constellations', 'solar_orbit', 'ufo', 'astronaut_helmet',
    'warp_helmet', 'wallach_spaceport', 'signal_from_tau_ceti', 'dream_dive_stars',
    'starlight_whales', 'liquid_moon', 'astral_aura'
  ],
  'Elements': [
    'fire', 'water', 'air', 'earth', 'lightning', 'balance', 'black_mana', 'blue_mana',
    'green_mana', 'red_mana', 'white_mana'
  ],
  'Cyberpunk': [
    'glitch', 'cybernetic', 'digital_sunrise', 'implant', 'cyber_katana', 'e_d_hacker',
    'hologram_dragon', 'buffering', 'hex_tiles'
  ],
  'Steampunk': [
    'steampunk_cat_ears', 'mech_flora', 'bowler_hat', 'brass_beats', 'timekeepers_clock',
    'flux_alchemy'
  ],
  'Pirates': [
    'pirate_captain', 'scallywag', 'good_ol_pepper', 'crossbones', 'cannon_fire', 'helmsman',
    'gone_fishin'
  ],
  'Japanese': [
    'kabuto', 'oni_mask', 'straw_hat', 'sakura_ink', 'sakura_warrior', 'shurikens_mask',
    'jingasa', 'koi_pond'
  ],
  'Halloween': [
    'spooky_cat_ears', 'spooky_cat_ears_midnight', 'candlelight', 'candlelight_crimson',
    'candlelight_dark', 'witch_hat_plum', 'witch_hat_midnight', 'zombie_food', 'zombie_food_purple',
    'jack_o_lantern', 'ghosts', 'graveyard_cat', 'treat_ghost', 'treat_pumpkin', 'treat_skull',
    'treat_spider', 'trick_ghost', 'trick_pumpkin', 'trick_skull', 'trick_spider', 'skully_charms'
  ],
  'Fall': [
    'fall_leaves', 'fall_leaves_scarlet', 'fall_leaves_woodland', 'autumn_crown', 'autumn_foliage',
    'autumns_arbor', 'autumns_arbor_aurora', 'pumpkin_spice', 'chrysanthemums_twilight',
    'chrysanthemums_morning', 'dusk_and_dawn', 'floral_harmony', 'floral_harmony_sunburst',
    'faces_of_the_moon', 'happy_harvest', 'lover_girl_autumn'
  ],
  'Winter': [
    'aurora', 'polar_bear_hat', 'string_lights', 'string_lights_aurora', 'string_lights_ember',
    'string_lights_dusk', 'string_lights_mix', 'snowglobe', 'snowglobe_wood', 'snowglobe_pink',
    'snowglobe_blue', 'snowglobe_green', 'fresh_pine', 'fresh_pine_cinnamon', 'fresh_pine_ribbon',
    'snowfall', 'ice_cube', 'icicle_gleaming', 'icicle_snowing', 'santa_cat_ears'
  ],
  'Spring': [
    'honeyblossom', 'dandelion_duo', 'hugh_the_rainbow', 'strawberry_vine', 'butterflies',
    'the_petal_pack', 'mushroom_1', 'mushroom_2', 'mushroom_3', 'mushroom_4', 'mushcaps',
    'shroomling', 'shroomling_blue', 'shroomling_brown', 'shroomling_pink', 'shroomling_purple',
    'a_real_fungi'
  ],
  'Lunar New Year': [
    'snakes_hug', 'lotus_flower', 'red_lantern', 'fan_flourish', 'lunar_lanterns',
    'firecrackers', 'dragons_smile', 'lucky_envelopes', 'koi_pond'
  ],
  'New Year': ['new_year_2024', 'new_year_2025'],
  'Valentines': [
    'heart_to_heart', 'heartstrings_blue', 'heartstrings_red', 'ring_of_roses_blue',
    'ring_of_roses_red', 'rose_bearer_blue', 'rose_bearer_pink', 'ruby_hearts',
    'freezer_bunny_lovebug', 'aim_for_love', 'lovestruck'
  ],
  'Confetti': [
    'confetti_festive', 'confetti_fire', 'confetti_ice', 'confetti_mint', 'confetti_star',
    'confetti_vaporwave'
  ],
  'Tech': [
    'disxcore_headset', 'pink_futuristic_ui', 'blue_futuristic_ui', 'green_futuristic_ui',
    'pink_headset', 'green_headset', 'blue_smoke', 'pink_smoke', 'green_smoke',
    'blue_gyroscope', 'pink_gyroscope', 'green_gyroscope', 'blue_shine_helmet',
    'pink_shine_helmet', 'green_shine_helmet', 'blue_hyper_helmet', 'pink_hyper_helmet',
    'green_hyper_helmet', 'joystick', 'tga_controller'
  ],
  'Arcade': [
    'joystick', 'clyde_invaders', 'pipedream', 'hot_shot', 'mallow_jump', 'slither_n_snack'
  ],
  'Monsters': [
    'beamchop', 'chuck', 'winkle', 'chewbert', 'doodlezard', 'glop', 'gawblehop',
    'chomp_chomp', 'cab_monster', 'lava_blobs', 'lava_blobs_blue', 'lava_blobs_pink',
    'lava_blobs_slime'
  ],
  'Misc': [
    'im_a_clown', 'ballerina', 'bandit_mask', 'beach_hat', 'big_dill_chain', 'bubble',
    'city_walls', 'finger_gun', 'gold_laurel_wreath', 'golden_hex', 'grass_toucher',
    'touch_grass', 'head_in_the_clouds', 'head_in_the_clouds_sunset', 'im_dancin',
    'infinite_swirl', 'i_love_repo', 'jet_ring', 'mirage', 'mirage_nightshade',
    'mirage_twilight', 'mirage_void', 'neon_decora_hair', 'neon_spike_choker',
    'neon_spike_choker_black', 'open_beta', 'press_f_black', 'press_f_white',
    'radiating_energy', 'radiating_energy_blue', 'radiating_energy_yellow', 'rawr_xd',
    'rift_butterfly', 'saw', 'scout', 'shadow', 'shield_saw', 'shower_stroll', 'skate',
    'split', 'starlight_revolver', 'starlight_tiara', 'stinkums', 'goblin_stinkums',
    'tactibear_flex', 'champions_tactibear', 'terrain_tiles', 'the_final_peel', 'trash',
    'victory_crown', 'wingmans_got_it', 'wingman_boba', 'wolf_morph', 'woolgathering',
    'yunara', 'espn', 'lights_camera_action_orange', 'lights_camera_action_teal',
    'mad_moxxi', 'moonlit_charms', 'mooncaps_blue', 'mooncaps_pink', 'mr_m', 'o_n_i',
    'panzy', 'pathojen', 'port_of_soul', 'rocket_puncher', 'sakura_scholar', 'descendant',
    'echo_4', 'eye_of_prophesy', 'friend_of_dex', 'glorio', 'gomah', 'got_xenoglossy',
    'hackclaw', 'kom', 'armamenter', 'angela_avatar', 'atsus_mask', 'wendys_x_wednesday',
    'r6_siege_x_avatar', 'blanket_green', 'blanket_orange', 'blanket_pink', 'blanket_purple',
    'box_white_blue', 'box_blue_yellow', 'box_green_red', 'box_red_white', 'box_red_white_blue',
    'teacup_blue', 'teacup_orange', 'teacup_pink', 'teacup_red'
  ]
};


const CATEGORY_LIST = ['Mine', 'All', ...Object.keys(CATEGORIES)];

const formatName = (id) =>
  id.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const getDecorationSrc = (id) => getDecorationUrl(id, 96);

// Build decorations list
const DECORATIONS = [
  { id: 'none', name: 'No Decoration', src: null, category: 'All' },
  ...ALL_DECORATION_IDS.map((id) => {
    const category = Object.entries(CATEGORIES).find(([, ids]) => ids.includes(id))?.[0] || 'Misc';
    return { id, name: formatName(id), src: getDecorationSrc(id), category };
  })
];

// Decoration Item Component with IntersectionObserver lazy loading
const DecorationItem = memo(({ decoration, selected, onSelect, userProfilePic, username, isLocked }) => {
  const containerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(() => !decoration.src || loadedCache.has(decoration.src));
  const [loaded, setLoaded] = useState(decoration.src ? loadedCache.has(decoration.src) : true);

  // Lazy load with IntersectionObserver
  useEffect(() => {
    if (!decoration.src || loadedCache.has(decoration.src)) return;

    // Reset visibility when decoration changes
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting visibility when the decoration prop changes
    setIsVisible(false);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '60px', threshold: 0 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [decoration.src, decoration.id]);

  const handleClick = useCallback(() => {
    if (isLocked) return;
    onSelect(decoration.id);
  }, [decoration.id, onSelect, isLocked]);

  return (
    <button
      ref={containerRef}
      onClick={handleClick}
      className={`relative aspect-square rounded-xl p-1.5 transition-all duration-200 ${
        isLocked
          ? 'bg-muted/30 cursor-not-allowed opacity-60'
          : selected
          ? 'bg-primary/15 ring-2 ring-primary shadow-sm active:scale-95'
          : 'bg-muted/40 hover:bg-muted/70 active:bg-muted active:scale-95'
      }`}
      title={isLocked ? `${decoration.name} (Locked)` : decoration.name}
      disabled={isLocked}
    >
      <div className="relative w-full h-full flex items-center justify-center">
        <div className="relative w-10 h-10 sm:w-12 sm:h-12">
          {decoration.src && (
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
              style={{ transform: 'scale(1.4)' }}
            >
              {/* Loading spinner */}
              {isVisible && !loaded && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                </div>
              )}
              {/* Image - only render when visible */}
              {isVisible && (
                <img
                  src={decoration.src}
                  alt={decoration.name}
                  className={`w-full h-full object-contain transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => {
                    loadedCache.add(decoration.src);
                    setLoaded(true);
                  }}
                />
              )}
            </div>
          )}
          <div className="absolute inset-0 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-primary/10">
            {userProfilePic ? (
              <img src={toAbsoluteUrl(userProfilePic)} alt="" className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/30 to-primary/10">
                <span className="text-[10px] font-semibold text-primary">{(username?.[0] || 'U').toUpperCase()}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      {isLocked && (
        <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/40 rounded-xl">
          <Lock className="w-4 h-4 text-zinc-400" />
        </div>
      )}
      {selected && !isLocked && (
        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-primary rounded-full flex items-center justify-center z-20 shadow-md ring-2 ring-background">
          <Check className="w-2.5 h-2.5 text-primary-foreground" />
        </div>
      )}
      {!decoration.src && (
        <div className="absolute inset-x-0 bottom-0 text-[8px] text-center text-muted-foreground font-medium">None</div>
      )}
    </button>
  );
}, (prev, next) =>
  prev.decoration.id === next.decoration.id &&
  prev.selected === next.selected &&
  prev.userProfilePic === next.userProfilePic &&
  prev.isLocked === next.isLocked
);

// Main Component
const DecorationPicker = ({ open, onOpenChange, currentDecoration, onSelect, userProfilePic, username, userRole, unlockedDecorations = [] }) => {
  const isAdmin = userRole === 'admin';
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Mine');
  const [pendingSelection, setPendingSelection] = useState(null);

  const displayedSelection = pendingSelection !== null ? pendingSelection : currentDecoration;
  const hasChanges = pendingSelection !== null && pendingSelection !== currentDecoration;

  // Flatten unlocked decorations
  const allUnlockedIds = useMemo(() => {
    const ids = new Set();
    unlockedDecorations.forEach(tierDecorations => {
      if (Array.isArray(tierDecorations)) {
        tierDecorations.forEach(id => ids.add(id));
      }
    });
    return ids;
  }, [unlockedDecorations]);

  // Filter decorations
  const filteredDecorations = useMemo(() => {
    return DECORATIONS.filter((decoration) => {
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!decoration.name.toLowerCase().includes(q) && !decoration.id.toLowerCase().includes(q)) {
          return false;
        }
      }
      // Category filter
      if (selectedCategory === 'Mine') {
        if (decoration.id === 'none') return true;
        if (isAdmin) return true;
        return allUnlockedIds.has(decoration.id);
      }
      if (selectedCategory === 'All') return true;
      if (decoration.id === 'none') return true;
      return decoration.category === selectedCategory;
    }).sort((a, b) => {
      if (a.id === 'none') return -1;
      if (b.id === 'none') return 1;
      const aUnlocked = allUnlockedIds.has(a.id);
      const bUnlocked = allUnlockedIds.has(b.id);
      if (aUnlocked && !bUnlocked) return -1;
      if (!aUnlocked && bUnlocked) return 1;
      return 0;
    });
  }, [search, selectedCategory, allUnlockedIds, isAdmin]);

  // Reset on close
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing the pending selection when the modal closes
    if (!open) setPendingSelection(null);
  }, [open]);

  const handleItemSelect = useCallback((id) => setPendingSelection(id), []);

  const handleSave = useCallback(() => {
    if (pendingSelection !== null) {
      onSelect(pendingSelection === 'none' ? null : pendingSelection);
      onOpenChange(false);
    }
  }, [pendingSelection, onSelect, onOpenChange]);

  const handleCancel = useCallback(() => {
    setPendingSelection(null);
    onOpenChange(false);
  }, [onOpenChange]);

  const handleRandom = useCallback(() => {
    const available = filteredDecorations.filter((d) => d.id !== 'none');
    if (available.length) {
      const random = available[Math.floor(Math.random() * available.length)];
      setPendingSelection(random.id);
    }
  }, [filteredDecorations]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-2xl h-[85vh] max-h-[700px] flex flex-col p-0 gap-0 overflow-hidden [&>button]:hidden">
        {/* Header */}
        <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Avatar Decorations</h2>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleRandom} title="Random">
                <Shuffle className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleCancel}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search decorations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          {/* Category Tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {CATEGORY_LIST.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
            {filteredDecorations.map((decoration) => (
              <DecorationItem
                key={`${selectedCategory}-${decoration.id}`}
                decoration={decoration}
                selected={displayedSelection === decoration.id || (decoration.id === 'none' && !displayedSelection)}
                onSelect={handleItemSelect}
                userProfilePic={userProfilePic}
                username={username}
                isLocked={!isAdmin && decoration.id !== 'none' && !allUnlockedIds.has(decoration.id)}
              />
            ))}
          </div>
          {filteredDecorations.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">No decorations found</div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-4 py-3 border-t border-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{filteredDecorations.length} decorations</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCancel}>Cancel</Button>
            <Button size="sm" onClick={handleSave} disabled={!hasChanges}>
              <Save className="w-4 h-4 mr-1" /> Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DecorationPicker;