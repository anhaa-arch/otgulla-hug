-- Allow new couple-themed game types in game_scores
alter table public.game_scores drop constraint if exists game_scores_game_type_check;
alter table public.game_scores add constraint game_scores_game_type_check
  check (game_type in ('heart-catcher', 'memory', 'bloom', 'signal'));
