-- Reelnest database schema for Supabase
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.movies (
  id           bigint generated always as identity primary key,
  title        text not null,
  description  text not null,
  genre        text not null,
  release_year int  not null,
  rating       numeric(2,1) default 0,
  duration_min int  default 100,
  maturity     text default 'U/A 13+',
  poster_url   text,
  video_url    text,
  color_a      text default '#6d28d9',
  color_b      text default '#0f172a',
  featured     boolean default false,
  created_at   timestamptz default now()
);

create table if not exists public.watchlist (
  user_id   uuid not null references auth.users(id) on delete cascade,
  movie_id  bigint not null references public.movies(id) on delete cascade,
  added_at  timestamptz default now(),
  primary key (user_id, movie_id)
);

alter table public.movies    enable row level security;
alter table public.watchlist enable row level security;

drop policy if exists "Movies are public"      on public.movies;
drop policy if exists "Users read own list"    on public.watchlist;
drop policy if exists "Users add to own list"  on public.watchlist;
drop policy if exists "Users remove from list" on public.watchlist;

create policy "Movies are public"      on public.movies    for select using (true);
create policy "Users read own list"    on public.watchlist for select using (auth.uid() = user_id);
create policy "Users add to own list"  on public.watchlist for insert with check (auth.uid() = user_id);
create policy "Users remove from list" on public.watchlist for delete using (auth.uid() = user_id);

create index if not exists movies_genre_idx on public.movies(genre);

insert into public.movies (title, description, genre, release_year, rating, duration_min, maturity, video_url, color_a, color_b, featured) values
('Midnight Protocol','A burned-out analyst discovers her city''s power grid is being rewritten by someone inside the agency.','Thriller',2025,8.4,118,'U/A 16+','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4','#7c3aed','#0b1020',true),
('Saltwater Kings','Three brothers inherit a failing fishing fleet and a debt to the wrong people.','Drama',2024,7.9,126,'U/A 16+','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4','#0ea5e9','#082f49',false),
('The Last Orchard','A quiet farm town hides a harvest that should not exist.','Thriller',2023,7.6,104,'U/A 16+',null,'#16a34a','#052e16',false),
('Paper Lanterns','Two strangers trade letters across a festival that only happens once a decade.','Romance',2025,8.1,109,'U 7+',null,'#f43f5e','#4c0519',false),
('Orbit Cadets','Teenage trainees must fly a decommissioned shuttle home after the station goes dark.','Sci-Fi',2026,8.7,121,'U/A 13+','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4','#6366f1','#1e1b4b',false),
('Neon Alley','A street-food vendor becomes the only witness to a corporate heist.','Action',2024,7.3,97,'U/A 16+',null,'#ec4899','#2e1065',false),
('Glasshouse','A family moves into a smart home that remembers everything.','Sci-Fi',2022,7.1,112,'U/A 13+',null,'#14b8a6','#042f2e',false),
('Monsoon Express','An overnight train, a missing passenger and twelve suspects.','Mystery',2025,8.0,115,'U/A 13+',null,'#f59e0b','#451a03',false),
('Dust & Thunder','Rival rodeo families settle a century-old score in one final season.','Action',2021,6.9,130,'U/A 13+',null,'#ea580c','#431407',false),
('Little Moon Bakery','A shy baker turns a night shift into the city''s best-kept secret.','Comedy',2024,7.8,95,'U 7+',null,'#facc15','#422006',false),
('Hollow Frequencies','A radio host starts receiving calls from the future.','Mystery',2023,8.2,107,'U/A 16+',null,'#8b5cf6','#1e1b4b',false),
('Backstage','A touring band''s last show goes sideways in the best possible way.','Comedy',2022,7.2,101,'U/A 13+',null,'#38bdf8','#0c4a6e',false),
('Ember Line','Wildfire crews race a storm front to save a mountain village.','Drama',2025,8.3,124,'U/A 13+',null,'#ef4444','#450a0a',false),
('Cartographers','Two rival mapmakers chase a coastline that keeps changing.','Adventure',2024,7.7,119,'U 7+',null,'#22c55e','#14532d',false),
('Skyward','A girl builds a glider from scrap and crosses the canyon nobody has crossed.','Adventure',2026,8.5,98,'U 7+',null,'#06b6d4','#164e63',false),
('Quiet Hours','Night nurses on a closing hospital ward share one last winter.','Drama',2023,8.0,110,'U/A 13+',null,'#a78bfa','#2e1065',false);
