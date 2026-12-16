import * as React from "react";

type PhoneFrameProps = {
  phoneRef?: (el: HTMLDivElement | null) => void;
  children: React.ReactNode;
};

export function PhoneFrame({ phoneRef, children }: PhoneFrameProps) {
  return (
    <div className="phone" aria-hidden="true" ref={phoneRef}>
      <div className="screen">{children}</div>
    </div>
  );
}

export function RecordScreen() {
  return (
    <div className="pscr">
      <div className="sb">
        <span>Sample</span>
        <span className="batt" />
      </div>
      <div className="ap">
        <h5>
          Record <span className="tag">Essentials</span>
        </h5>
        <div className="row" data-s="1">
          <span>Blood group</span>
          <b className="num">O+</b>
        </div>
        <div className="row" data-s="1">
          <span>Allergies</span>
          <b>Penicillin</b>
        </div>
        <div className="row" data-s="2">
          <span>Medicines</span>
          <b>Blood thinner</b>
        </div>
        <div className="row" data-s="2">
          <span>Conditions</span>
          <b>None</b>
        </div>
        <div className="row" data-s="2">
          <span>Pregnancy</span>
          <b className="na">Not answered</b>
        </div>
        <div className="pcard" data-s="3">
          <div className="sp">
            <b>Readiness</b>
            <span className="num">70%</span>
          </div>
          <div className="bar">
            <i style={{ ["--w" as string]: "70%" }} />
          </div>
          <div className="mut">Add a response team to reach 80%.</div>
        </div>
        <div className="pcard" data-s="4">
          <b>Biological age</b>
          <div className="big">
            33.0 <span>± 3.2 years</span>
          </div>
          <div className="mut">Tap to see the working</div>
        </div>
      </div>
    </div>
  );
}

type DailyScreenProps = {
  qlRef: (el: HTMLSpanElement | null) => void;
  weekNumberRef: (el: HTMLSpanElement | null) => void;
  weekBarRef: (el: HTMLElement | null) => void;
};

export function DailyScreen({ qlRef, weekNumberRef, weekBarRef }: DailyScreenProps) {
  return (
    <div className="pscr">
      <div className="sb">
        <span>Sample</span>
        <span className="batt" />
      </div>
      <div className="ap">
        <h5>
          Daily <span className="tag leaf">Quick log</span>
        </h5>
        <div className="ql">
          <span ref={qlRef} />
          <span className="cur" />
        </div>
        <div data-s="2">
          <div className="lbl">Filed</div>
          <div className="entry">
            <b>Run</b>
            <span className="num">5.0 km · 28:00</span>
            <span className="num sub">5:36 per km · 343 kcal</span>
          </div>
          <div className="entry">
            <b>Lunch</b>
            <span>rice, chicken</span>
          </div>
          <div className="entry">
            <b>Sleep</b>
            <span className="num">6 h</span>
          </div>
        </div>
        <div className="pcard" data-s="3">
          <div className="sp">
            <b>This week</b>
            <span className="num">
              <span ref={weekNumberRef}>82</span> of 150 min
            </span>
          </div>
          <div className="bar">
            <i ref={weekBarRef} style={{ ["--w" as string]: "55%" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmergencyScreen() {
  return (
    <>
      <div className="sb on-red">
        <span>Sample</span>
        <span className="batt" />
      </div>
      <div className="eh">
        <h5>
          Emergency <span className="tag">112</span>
        </h5>
        <div>It happened to me</div>
      </div>
      <div className="ap">
        <div className="said hang" data-s="1">
          “My leg is <mark>bleeding</mark> badly”
        </div>
        <div className="urg" data-s="2">
          <b>Dire</b>
          <span>Life may be at risk</span>
        </div>
        <div data-s="3" className="stp">
          <div className="lbl">Step 1 of 4</div>
          <div className="step1">Press hard on the wound with a clean cloth.</div>
        </div>
        <div className="warn" data-s="4">
          <b>From the record:</b> takes a blood thinner, so bleeding may be hard to stop. Keep
          pressing.
        </div>
      </div>
      <div className="callbar" data-s="2">
        <div className="c">Call 112</div>
        <small>Put the call on speaker</small>
      </div>
    </>
  );
}
