-- Per-room X25519 keypair so the host can re-share player links.
-- Player tokens are sealed to host_pub on join; host_priv_enc is the private
-- key encrypted with a key derived from the host token (never stored).
alter table rooms add column host_pub text not null default '';
alter table rooms add column host_priv_enc text not null default '';
alter table rooms alter column host_pub drop default;
alter table rooms alter column host_priv_enc drop default;
