create index user_profiles_person on user_profiles (lower(first_name), lower(last_name), birth_date);
