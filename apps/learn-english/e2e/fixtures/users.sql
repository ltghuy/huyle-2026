-- Two signed-in learners for e2e (feature 023), loaded by `pnpm e2e:seed` into
-- the e2e D1 only. `signInAs` in e2e/helpers.ts signs these session tokens; keep
-- the ids, names and tokens in step with `E2E_USERS` there.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-minh', 'Minh Anh', 'minh@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-lan', 'Lan', 'lan@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-minh', 'e2e-minh', 'e2e-token-minh', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-lan', 'e2e-lan', 'e2e-token-lan', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

-- Two more learners for the friends spec (feature 031), with one finished match between them so
-- "Kết bạn" shows in their match history. Only that spec uses them, so it can change their
-- friendship while the Arena specs play with Minh and Lan in parallel.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-khoa', 'Khoa', 'khoa@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-hoa', 'Hoa', 'hoa@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-khoa', 'e2e-khoa', 'e2e-token-khoa', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-hoa', 'e2e-hoa', 'e2e-token-hoa', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

INSERT INTO `arena_matches` (`match_id`, `user_id`, `opponent_id`, `opponent_name`, `opponent_image`, `won`, `forfeit`, `rounds_won`, `opponent_rounds_won`, `rounds`, `mode`, `level`, `best_of`, `ended_at`) VALUES
  ('e2e-friends-match', 'e2e-khoa', 'e2e-hoa', 'Hoa', NULL, 1, 0, 1, 0, '[{"round":1,"mine":7,"theirs":5,"won":true,"suddenDeath":false,"onTime":false}]', 'listen', 'A2', 1, 1767225600000),
  ('e2e-friends-match', 'e2e-hoa', 'e2e-khoa', 'Khoa', NULL, 0, 0, 0, 1, '[{"round":1,"mine":5,"theirs":7,"won":false,"suddenDeath":false,"onTime":false}]', 'listen', 'A2', 1, 1767225600000);

-- A learner for the AI grading tests in the translate spec (feature 033), so they need no one else's account.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-thu', 'Thư', 'thu@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-thu', 'e2e-thu', 'e2e-token-thu', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

-- Two learners for the challenge spec (feature 035): it makes them friends and back, so it
-- uses its own pair while the friends spec changes Khoa and Hoa in parallel.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-an', 'An', 'an@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-binh', 'Bình', 'binh@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-an', 'e2e-an', 'e2e-token-an', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-binh', 'e2e-binh', 'e2e-token-binh', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

-- Three learners for the team match spec (feature 039), so it shares no account with the other
-- Arena specs running in parallel.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-tam', 'Tâm', 'tam@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-uyen', 'Uyên', 'uyen@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-vy', 'Vy', 'vy@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-tam', 'e2e-tam', 'e2e-token-tam', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-uyen', 'e2e-uyen', 'e2e-token-uyen', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-vy', 'e2e-vy', 'e2e-token-vy', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

-- Two learners for the community spec (feature 041), so it shares no account with the other Arena specs.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-quang', 'Quang', 'quang@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-phuong', 'Phương', 'phuong@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-quang', 'e2e-quang', 'e2e-token-quang', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-phuong', 'e2e-phuong', 'e2e-token-phuong', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

-- Two learners for the Cộng đồng invite spec (feature 045). Never friends, so the invite only works through the online list.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-giang', 'Giang', 'giang@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-hieu', 'Hiếu', 'hieu@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-giang', 'e2e-giang', 'e2e-token-giang', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-hieu', 'e2e-hieu', 'e2e-token-hieu', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

-- Two friends for the plant spec (feature 046): Mai tends Nam's plant. Friends from the start, and
-- no other spec uses them.
INSERT INTO `user` (`id`, `name`, `email`, `email_verified`, `image`, `stats_opt_out`, `created_at`, `updated_at`) VALUES
  ('e2e-mai', 'Mai', 'mai@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000),
  ('e2e-nam', 'Nam', 'nam@e2e.test', 1, NULL, 0, 1767225600000, 1767225600000);

INSERT INTO `session` (`id`, `user_id`, `token`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
  ('e2e-session-mai', 'e2e-mai', 'e2e-token-mai', 4102444800000, NULL, NULL, 1767225600000, 1767225600000),
  ('e2e-session-nam', 'e2e-nam', 'e2e-token-nam', 4102444800000, NULL, NULL, 1767225600000, 1767225600000);

INSERT INTO `friendships` (`user_id`, `friend_id`, `created_at`) VALUES
  ('e2e-mai', 'e2e-nam', 1767225600000),
  ('e2e-nam', 'e2e-mai', 1767225600000);
