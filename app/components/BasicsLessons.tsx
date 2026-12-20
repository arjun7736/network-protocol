import { useState } from "react";
import { lessons } from "../protocols";

export default function BasicsLessons({
  onOpenVisualizer,
}: {
  onOpenVisualizer: () => void;
}) {
  const [lesson, setLesson] = useState(0);
  const [answer, setAnswer] = useState<number>();

  return (
    <>
      <div className="intro">
        <h1>
          Learn the <em>Basics</em>
        </h1>
        <p>
          Start with the devices, addresses, and layers that make networks work.
        </p>
      </div>
      <div className="learning">
        <div className="panel lesson-list">
          {lessons.map(([title], index) => (
            <button
              type="button"
              key={title}
              aria-pressed={lesson === index}
              className={lesson === index ? "selected" : ""}
              onClick={() => {
                setLesson(index);
                setAnswer(undefined);
              }}
            >
              {index + 1}. {title}
            </button>
          ))}
        </div>
        <section className="panel detail">
          <h2>{lessons[lesson][0]}</h2>
          <p>{lessons[lesson][1]}</p>
          <h3>{lessons[lesson][2]}</h3>
          <div className="controls quiz">
            {lessons[lesson][3].map((option, index) => (
              <button
                key={option}
                className={
                  answer === index ? "selected secondary" : "secondary"
                }
                aria-pressed={answer === index}
                onClick={() => setAnswer(index)}
              >
                {option}
              </button>
            ))}
          </div>
          <p role="status">
            {answer === 0
              ? "Correct."
              : answer === 1
                ? "Read the explanation and try again."
                : ""}
          </p>
          {answer === 0 && (
            <button
              className="primary"
              onClick={() => {
                if (lesson === lessons.length - 1) onOpenVisualizer();
                else {
                  setLesson(lesson + 1);
                  setAnswer(undefined);
                }
              }}
            >
              {lesson === lessons.length - 1
                ? "Open Visualizer"
                : "Next Lesson"}
            </button>
          )}
        </section>
      </div>
    </>
  );
}
