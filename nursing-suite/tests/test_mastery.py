import unittest

from apps.mastery_math import TOPICS, generate, score


class MasteryMathTests(unittest.TestCase):
    def test_every_template_has_an_independent_reference_result(self):
        expected = [0.75, 15, 18, 90, 2400, 250, 4, 360, 125, 25,
                    50, 40, -150, 25, 2, 320, 180, 12]
        self.assertEqual([round(topic.calculate(*topic.example), 8) for topic in TOPICS], expected)

    def test_seeded_generation_repeats_and_varies(self):
        for topic in TOPICS:
            with self.subTest(topic=topic.key):
                first = generate(42, topic.key, 3)
                self.assertEqual(first, generate(42, topic.key, 3))
                self.assertEqual(len(set(first.options)), 4)
                self.assertEqual(first.options[first.correct_option], first.answer)
                self.assertGreater(len({generate(seed, topic.key, 3).inputs for seed in range(10)}), 1)

    def test_score_distinguishes_rounding_conversion_and_calculation(self):
        question = generate(42, "drip", 2)
        self.assertEqual(score(question.raw, question.raw, 1, 0, 0), "Rounding")
        self.assertEqual(score(12, 0.012, 1000, 3, 0), "Correct")
        self.assertEqual(score(12, 12, 1000, 3, 0), "Unit conversion")
        self.assertEqual(score(12, 12, None, 3, 0), "Incompatible unit")
        self.assertEqual(score(12, 9, 1, 3, 0), "Calculation")

    def test_invalid_generation_parameters_are_rejected(self):
        for args in ((-1, "drip", 1), (2, "drip", 4), (2, "invalid", 1)):
            with self.subTest(args=args), self.assertRaises(ValueError):
                generate(*args)

    def test_variations_obey_notation_and_scenario_constraints(self):
        for seed in range(64):
            for level in (1, 2, 3):
                self.assertTrue(1 <= generate(seed, "scientific", level).inputs[0] < 10)
                self.assertIn(generate(seed, "drip", level).inputs[1], (10, 15, 20, 60))
                cards, packs, _ = generate(seed, "ratio", level).inputs
                self.assertEqual(cards % packs, 0)
