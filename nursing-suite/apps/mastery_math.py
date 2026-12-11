from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from math import sqrt
from random import Random
from typing import Callable


@dataclass(frozen=True)
class Topic:
    key: str
    name: str
    unit: str
    example: tuple
    ranges: tuple
    prompt: str
    method: str
    mistake: str
    calculate: Callable
    places: int = 2


TOPICS = (
    Topic("fraction", "Basic arithmetic and fractions", "decimal", (1, 2, 1, 4), ((1, 4), (5, 10), (1, 5), (6, 12)),
          "Add {0}/{1} and {2}/{3}. Give a decimal.", "Convert to a common denominator. Add the numerators and divide by the common denominator.",
          "Adding the denominators.", lambda a, b, c, d: (a*d + b*c)/(b*d)),
    Topic("percentage", "Decimals and percentages", "%", (3, 20), ((1, 9), (12, 40)),
          "{0} out of {1} items passed an arithmetic check. What percentage passed?",
          "Divide the passing count by the total count, then multiply by 100.",
          "Reporting the decimal proportion as a percentage.", lambda a, b: 100*a/b),
    Topic("ratio", "Ratios and proportions", "items", (6, 2, 6), ((2, 15), (2, 8), (2, 10)),
          "{0} practice cards fill {1} packs at a constant rate. How many cards are equivalent to {2} packs?",
          "Divide cards by packs for cards per pack, then multiply by the target pack count.",
          "Reversing the cards-per-pack ratio.", lambda a, b, c: a*c/b),
    Topic("dimensions", "Dimensional analysis", "min", (1.5,), ((1, 9),),
          "Convert {0} hours to minutes using a factor with units.",
          "Multiply hours by 60 min / 1 h. Cancel hours.",
          "Placing minutes in the denominator.", lambda a: a*60),
    Topic("scientific", "Scientific notation", "number", (2.4, 3), ((1, 9), (2, 5)),
          "Expand {0} × 10^{1} to a standard number.",
          "Multiply the coefficient by 10 raised to the exponent.",
          "Multiplying by the exponent itself.", lambda a, b: a*10**b),
    Topic("conversion", "Medical unit conversions", "mg", (0.25,), ((1, 9),),
          "Convert {0} g of a simulated powder to mg.",
          "Multiply by 1,000 mg / 1 g. Cancel grams.",
          "Dividing by 1,000 when moving to a smaller unit.", lambda a: a*1000),
    Topic("dosage", "Medication dosage mathematics", "mL", (60, 30, 2), ((10, 90), (10, 50), (1, 4)),
          "A fictional training sample calls for {0} mg. The labelled strength is {1} mg in {2} mL. Find the sample volume.",
          "Divide target mg by label mg, then multiply by label mL. The mg cancel.",
          "Using the label mass as the requested mass.", lambda a, b, c: a*c/b),
    Topic("weight", "Weight-based dosage exercises", "mg", (6, 60), ((1, 8), (40, 85)),
          "A fictional exercise assigns {0} mg/kg to a model of mass {1} kg. Find the mathematical amount.",
          "Multiply mg/kg by kg. The result is in mg.",
          "Dividing by mass instead of multiplying.", lambda a, b: a*b),
    Topic("infusion", "Intravenous infusion mathematics", "mL/h", (500, 4), ((2, 9), (2, 9)),
          "A simulation distributes {0} mL evenly across {1} hours. Find the flow in mL/h.",
          "Divide simulated volume in mL by duration in hours.",
          "Using minutes in a per-hour calculation.", lambda a, b: a/b),
    Topic("drip", "IV drip-rate mathematics", "gtt/min", (300, 20, 240), ((2, 9), (10, 20), (90, 300)),
          "A demo rig uses {0} mL, a factor of {1} gtt/mL and {2} minutes. Find the drip rate.",
          "Multiply volume by the drop factor, then divide by minutes. The mL cancel.",
          "Dividing by the drop factor or using hours for minutes.", lambda a, b, c: a*b/c, 0),
    Topic("dilution", "Concentration and dilution", "mL", (20, 5, 200), ((15, 35), (2, 8), (50, 200)),
          "A training solution is {0} mg/mL. Find the stock volume for a mathematical target of {1} mg/mL in {2} mL final volume.",
          "Multiply final concentration by final volume to find solute mass. Divide that mass by stock concentration.",
          "Treating final volume as the amount of diluent.", lambda a, b, c: b*c/a),
    Topic("reconstitution", "Reconstitution mathematics", "mg/mL", (400, 10), ((2, 9), (5, 20)),
          "A fictional exercise specifies {0} mg dissolved to a stated final volume of {1} mL. Calculate the concentration.",
          "Divide the stated amount of solute by the stated final volume.",
          "Substituting the volume added for the stated final volume.", lambda a, b: a/b),
    Topic("balance", "Fluid intake and output", "mL", (550, 700), ((2, 9), (2, 9)),
          "A mannequin chart shows {0} mL intake and {1} mL output. Find the signed net balance.",
          "Subtract total output from total intake. Keep the sign.",
          "Reporting a deficit as a positive amount.", lambda a, b: a-b),
    Topic("bmi", "Body mass index", "kg/m²", (64, 1.6), ((45, 92), (15, 20)),
          "A synthetic profile has mass {0} kg and height {1} m. Calculate BMI.",
          "Square height in metres, then divide mass in kg by that squared height.",
          "Using centimetres or dividing by unsquared height.", lambda a, b: a/b**2),
    Topic("bsa", "Body surface area", "m²", (80, 180), ((45, 92), (150, 200)),
          "For a synthetic profile of {0} kg and {1} cm, calculate Mosteller body surface area.",
          "Multiply kg by cm, divide by 3,600, then take the square root.",
          "Using metres with the centimetre-based constant.", lambda a, b: sqrt(a*b/3600)),
    Topic("nutrition", "Nutrition mathematics", "kcal", (1.6, 200), ((1, 9), (2, 9)),
          "A fictional nutrition label shows {0} kcal/mL. Calculate the energy in {1} mL.",
          "Multiply energy per mL by volume in mL. The mL cancel.",
          "Dividing by volume when calculating total energy.", lambda a, b: a*b),
    Topic("time", "Time and rate calculations", "min", (450, 150), ((2, 9), (50, 150)),
          "How many minutes does a simulation running at {1} mL/h take to move {0} mL?",
          "Divide volume by the hourly rate to find hours. Multiply by 60 min/h.",
          "Reporting the intermediate hours as minutes.", lambda a, b: a/b*60),
    Topic("epidemiology", "Introductory epidemiological calculations", "%", (24, 200), ((3, 40), (100, 400)),
          "In a synthetic cohort of {1} people initially at risk, {0} develop a condition during the observation period. Find incidence proportion as a percentage.",
          "Divide new cases by the initially at-risk cohort size, then multiply by 100.",
          "Including existing cases in the numerator.", lambda a, b: 100*a/b),
)
BY_KEY = {topic.key: topic for topic in TOPICS}
UNIT_FACTORS = {("g", "mg"): 1000, ("mg", "g"): .001, ("L", "mL"): 1000,
                ("mL", "L"): .001, ("h", "min"): 60, ("min", "h"): 1/60,
                ("L/h", "mL/h"): 1000, ("mL/h", "L/h"): .001,
                ("g/L", "mg/mL"): 1, ("proportion", "%"): 100}


@dataclass(frozen=True)
class Question:
    inputs: tuple
    prompt: str
    raw: float
    answer: float
    options: tuple
    correct_option: int
    solution: str


def rounded(value, places):
    return float(Decimal(str(value)).quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP))


def generate(seed, key, level):
    if type(seed) is not int or seed < 0 or key not in BY_KEY or type(level) is not int or not 1 <= level <= 3:
        raise ValueError("Provide a nonnegative integer seed, a known topic and difficulty 1–3.")
    topic = BY_KEY[key]
    random = Random(f"bgm-mastery-v1/{seed}/{key}/{level}")
    inputs = [random.randint(low, low + (high-low)*level//3) for low, high in topic.ranges]
    for index, example in enumerate(topic.example):
        if topic.ranges[index][1] < 10 and isinstance(example, float):
            inputs[index] /= 10
    if key == "scientific":
        inputs[0] = round(1 + inputs[0], 1)
    if key == "ratio":
        inputs[0] *= inputs[1]
    if key == "drip":
        inputs[1] = random.choice((10, 15, 20, 60)[:level+1])
    if key in {"infusion", "drip", "reconstitution", "balance", "time"}:
        inputs[0] *= 100
    if key == "balance":
        inputs[1] *= 100
    if key == "bmi":
        inputs[1] /= 10
    if key == "nutrition":
        inputs[1] *= 100
    raw = topic.calculate(*inputs)
    answer = rounded(raw, topic.places)
    interval = max(10 ** -topic.places, abs(answer) / 5)
    options = [answer] + [rounded(answer + multiplier*interval, topic.places) for multiplier in (1, 2, 3)]
    random.shuffle(options)
    solution = f"{topic.method} Result before rounding: {raw:.10g}. Report {answer:g} {topic.unit}."
    return Question(tuple(inputs), topic.prompt.format(*inputs), raw, answer, tuple(options), options.index(answer), solution)


def score(raw, answer, factor, places, tolerance):
    if factor is None:
        return "Incompatible unit"
    expected = rounded(raw, places)
    converted = answer * factor
    if abs(converted - expected) <= tolerance + 1e-10:
        return "Correct"
    if factor != 1 and abs(answer - expected) <= tolerance + 1e-10:
        return "Unit conversion"
    if abs(converted - raw) <= max(tolerance, 1e-10):
        return "Rounding"
    return "Calculation"
