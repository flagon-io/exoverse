/**
 * What a place is that Overture's list of places has, by its word for it: a trade of ours, or what sort of building such a place says
 * something about. Only the server reads that list (internal/maps/found.go); this is here since the trades are, and `make content` takes
 * it there. The words are those of the taxonomy, https://docs.overturemaps.org/guides/places/. A place has a word for itself and for all
 * it belongs to, and the closest one that is in here counts: a ramen restaurant is noodles, and one that nobody listed is food.
 */
import type { Trade } from './brands'

const words = <W extends string>(all: Partial<Record<W, string>>) => Object.fromEntries(Object.entries(all).flatMap(([is, own]) => (own as string).split(' ').map((w) => [w, is]))) as Record<string, W>

/** What is sold there. none: it is on wheels, on a wall or in somebody's flat, and has no door of its own. */
export const FOUND = words<Trade | 'none'>({
  food: 'restaurant fast_food_restaurant diner food_court tapas_bar gastropub cafeteria', noodles: 'asian_restaurant', sushi: 'sushi_restaurant poke_restaurant', trattoria: 'italian_restaurant mediterranean_restaurant', pizza: 'pizza_restaurant',
  burgers: 'burger_restaurant hot_dog_restaurant', steak: 'meat_restaurant steakhouse barbecue_restaurant brazilian_restaurant', tacos: 'latin_american_restaurant', bistro: 'french_restaurant bistro', seafood: 'seafood_restaurant', curry: 'south_asian_restaurant',
  chicken: 'chicken_restaurant chicken_wings_restaurant', kebab: 'middle_eastern_restaurant', sandwiches: 'sandwich_shop delicatessen bagel_shop', bakery: 'bakery dessert_shop', ice: 'ice_cream_shop gelato_shop frozen_yogurt_shop', donuts: 'donut_shop', sweets: 'candy_store',
  coffee: 'cafe coffee_shop smoothie_juice_bar', tea: 'bubble_tea_shop tea_room', bar: 'bar lounge comedy_club karaoke_venue brewery distillery', pub: 'pub', club: 'dance_club', garden: 'beer_garden',
  groceries: 'grocery_store superstore warehouse_club_store specialty_foods_store', corner: 'convenience_store', greens: 'produce_store', butcher: 'butcher_shop', wine: 'liquor_store beer_wine_spirits_store', kiosk: 'tobacco_shop smoke_and_vape_store newspaper_and_magazines_store',
  clothes: 'fashion_and_apparel_store department_store second_hand_clothing_store tailor fabric_store', shoes: 'shoe_store', jewelry: 'jewelry_store', optician: 'eyewear_store optometry', furniture: 'furniture_store home_goods_store home_decor_store carpet_store lighting_store mattress_store',
  hardware: 'hardware_home_and_garden_store key_and_locksmith', pharmacy: 'pharmacy_and_drug_store medical_supply_store', souvenirs: 'gift_shop souvenir_store flowers_and_gifts_store', florist: 'florist', books: 'books_music_and_video_store office_supply_store',
  phones: 'electronics_store it_service_and_computer_repair', beauty: 'personal_care_and_beauty_store spa skin_care_and_makeup massage_therapy eyelash_service hair_removal', sports: 'sporting_goods_store', bikes: 'bike_store bike_rental', toys: 'toys_and_games_store hobby_shop video_game_store',
  antiques: 'second_hand_store musical_instrument_and_pro_audio_store vinyl_record_store', stuff: 'specialty_store discount_store', pets: 'animal_and_pet_store veterinary_care pet_care_service', salon: 'hair_salon beauty_salon nail_salon barber body_modification', gym: 'gym fitness_studio martial_arts_club dance_studio',
  doctor: 'dental_clinic doctors_office primary_care_or_general_clinic walk_in_clinic urgent_care_clinic emergency_or_urgent_care_facility', bank: 'bank_or_credit_union', post: 'post_office', laundry: 'laundry_service', office: 'travel_agent real_estate_agent printing_service insurance_agency',
  hotel: 'hotel hostel resort inn', cinema: 'movie_theater', theater: 'theatre_venue', garage: 'automotive_service', parts: 'vehicle_parts_store', dealer: 'vehicle_dealer', cycles: 'motorcycle_dealer', wash: 'car_wash', fuel: 'gas_station', library: 'library',
  bowling: 'bowling_alley', pool: 'pool_billiards', arcade: 'arcade', lasertag: 'laser_tag', rink: 'skating_rink', escape: 'escape_room', art: 'art_gallery',
  none: 'food_truck_stand holiday_rental_home atm adult_entertainment_venue food_delivery_service rental_kiosk pop_up_store fitness_trainer casino farmers_market',
})
/** What it says about the building it is in. */
export const SORTS = words<'office' | 'hotel' | 'mall' | 'school' | 'university' | 'hospital' | 'factory'>({
  office: 'corporate_or_business_office professional_service legal_service financial_service real_estate_service media_service design_service technical_service b2b_service building_or_construction_service government_office outpatient_care_facility medical_service insurance_agency civic_organization labor_union',
  hotel: 'hotel hostel resort', mall: 'shopping_mall', school: 'school', university: 'college_university', hospital: 'hospital', factory: 'manufacturer industrial_facility_or_service',
})
