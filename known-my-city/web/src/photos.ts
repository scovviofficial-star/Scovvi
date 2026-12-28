// Real photographs, free to reuse with credit, from Wikimedia Commons. All are cropped.
// A story shows one of these as a "File photo" until it has a picture of its own that you are licensed to use.
export const PHOTOS: Record<string, { by: string; lic: string; file: string; what: string }> = {
  city: { by: 'Ravibhalli', lic: 'CC BY-SA 3.0', file: 'BELLARY_FORT_2.jpg', what: 'Ballari from the fort' },
  fort: { by: 'Ravibhalli', lic: 'CC BY-SA 3.0', file: 'BELLARY_FORT_3.jpg', what: 'Ballari Fort' },
  highway: { by: 'Vikas Rana', lic: 'CC BY 2.0', file: 'An_Indian_Highway_in_Karnataka_2009.jpg', what: 'A highway in Karnataka' },
  police: { by: 'Defence19', lic: 'CC BY 3.0', file: 'Karnataka_Police_Tata_Vehicle.JPG', what: 'A Karnataka Police vehicle' },
  airport: { by: 'Manjunathk 92', lic: 'CC BY-SA 4.0', file: 'Hubballi_Airport_new_Terminal.jpg', what: 'Hubballi airport' },
  campus: { by: 'Sachin alagur', lic: 'CC BY-SA 4.0', file: 'Karnataka_College_of_Arts_and_Science,_Dharwad,_Karnataka,_India_(2018).jpg', what: 'Karnataka College, Dharwad' },
  stadium: { by: 'KshitizBathwal / Skyscape Photography', lic: 'CC BY-SA 4.0', file: 'Sree_Kanteerava_Stadium.jpg', what: 'Sree Kanteerava Stadium, Bengaluru' },
  street: { by: 'Annapoornima koppad', lic: 'CC BY 4.0', file: 'Malleswaram_vegetable_market,_Bangalore.jpg', what: 'A market street in Bengaluru' },
  market: { by: 'Prof tpms', lic: 'CC BY-SA 4.0', file: 'Vegetable_shop_in_Maddur.jpg', what: 'Vegetables in Maddur' },
  cafe: { by: 'Dev Jadiya', lic: 'CC BY-SA 4.0', file: 'South_Indian_filter_coffee_served_in_traditional_stainless_steel_davara_and_tumbler_at_Rameshwaram_Cafe_in_Bengaluru_Airport,_India.jpg', what: 'Filter coffee' },
  food: { by: 'Zara hussain khan', lic: 'CC BY-SA 4.0', file: 'Matka_Veg_Biryani_Tumkur_Karnataka.jpg', what: 'Pot biryani, Tumakuru' },
  festival: { by: 'Pinakpani', lic: 'CC BY-SA 4.0', file: 'Diwali_lamps_in_India_06.jpg', what: 'Diwali lamps' },
  stage: { by: 'Shixart1985', lic: 'CC BY 2.0', file: 'Live_band_performance_at_an_outdoor_concert_with_lights_and_energetic_crowd_during_nighttime.jpg', what: 'A concert crowd' },
  hospital: { by: 'Shyjucherian98', lic: 'CC BY-SA 4.0', file: 'Hospital_main_building_masking_the_evening_sunset.jpg', what: 'A hospital in Karnataka' },
  salon: { by: 'Tshrinivasan', lic: 'CC BY-SA 3.0', file: 'Barber_shop.jpeg', what: 'A barber shop' },
  gym: { by: 'Shixart1985', lic: 'CC BY 2.0', file: 'A_close-up_view_of_a_set_of_heavy_dumbbells.jpg', what: 'Gym weights' },
  garage: { by: 'Ian Gratton', lic: 'CC BY 2.0', file: 'Motorcycle_repair_shop,_Bangkok_(8270996736).jpg', what: 'A motorcycle repair shop' },
  hotel: { by: 'Rakesh', lic: 'CC BY-SA 2.0', file: 'Hotel_room_in_Mumbai_(238516872).jpg', what: 'A hotel room in Mumbai' },
  shop: { by: 'Syced', lic: 'CC0', file: 'Recycled_thread_made_from_old_jeans,_on_display_in_Hikarie.jpg', what: 'Denim jeans' },
};
export const photo = (kind: string) => PHOTOS[kind] ? kind : 'city';
export const page = (kind: string) => 'https://commons.wikimedia.org/wiki/File:' + PHOTOS[photo(kind)].file;
