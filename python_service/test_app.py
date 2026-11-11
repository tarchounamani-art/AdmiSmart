import unittest

from app import (
    CriterionPayload,
    DimensionPayload,
    GenerateQuestionsRequest,
    ProgramPayload,
    QuestionTypeCount,
    build_prompt,
)


class BuildPromptTest(unittest.TestCase):
    def test_build_prompt_keeps_example_json_literal(self):
        request = GenerateQuestionsRequest(
            language="EN",
            educationalLevel="BACHELOR",
            interest="AI / software development",
            duration=45,
            questionsPerType=QuestionTypeCount(QCM=2, QROC=1, WRITING=1),
            program=ProgramPayload(
                id=4,
                name="IT with dimension",
                description="Informatique",
                dimensions=[
                    DimensionPayload(
                        id=1,
                        name="COMMUNICATION",
                        weight=35,
                        criteria=[
                            CriterionPayload(
                                id=1,
                                name="PRONONTIATION",
                                weight=22,
                                order=1,
                            )
                        ],
                    )
                ],
            ),
        )

        prompt = build_prompt(request)

        self.assertIn('"type": "QCM"', prompt)
        self.assertIn('"question": "..."', prompt)
        self.assertIn('"options": ["...", "...", "...", "..."]', prompt)


if __name__ == "__main__":
    unittest.main()
