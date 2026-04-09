-- Earlier app versions incremented initial_capital when logging capital_additions,
-- while the client also summed additions — double-counting the deposit base.
-- Restore initial_capital to mean "initial only" so pool = initial + sum(additions).
UPDATE `portfolio_settings`
SET `initial_capital` = `initial_capital` - COALESCE(
	(SELECT SUM(`amount`) FROM `capital_additions`),
	0
)
WHERE `id` = 1;
