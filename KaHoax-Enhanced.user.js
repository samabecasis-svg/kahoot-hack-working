// ==UserScript==
// @name         KaHoax Enhanced
// @version      2.0.0
// @description  Enhanced KaHoax with password protection, score answer mode, hide/shutoff hotkeys
// @namespace    https://github.com/KRWCLASSIC
// @match        https://kahoot.it/*
// @icon         https://raw.githubusercontent.com/KRWCLASSIC/KaHoax/refs/heads/main/kahoot.svg
// @grant        none
// ==/UserScript==
(function() {
    var Version = '2.0.0';
    const PASSWORD = '8888'; // Password to enable hacks
    let isEnabled = false; // Whether hacks are enabled
    
    // Auto-clear console on paste and shutoff
    console.clear();

    var questions = [];
    var info = {
        numQuestions: 0,
        questionNum: -1,
        lastAnsweredQuestion: -1,
        defaultIL: true,
        ILSetQuestion: -1,
    };
    var PPT = 900;
    var Answered_PPT = 900;
    var autoAnswer = false;
    var showAnswers = false;
    var scoreAnswerMode = false; // New: Score answer mode
    var inputLag = 100; // Ping compensation
    var lastValidQuizID = null;

    // --- PASSWORD PROTECTION UI ---
    function showPasswordPrompt() {
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.zIndex = '99999';

        const dialog = document.createElement('div');
        dialog.style.backgroundColor = '#1e1e1e';
        dialog.style.padding = '30px';
        dialog.style.borderRadius = '10px';
        dialog.style.textAlign = 'center';
        dialog.style.boxShadow = '0 0 20px rgba(0, 0, 0, 0.9)';

        const title = document.createElement('h2');
        title.textContent = 'KaHoax Enhanced';
        title.style.color = 'white';
        title.style.marginBottom = '15px';

        const prompt = document.createElement('p');
        prompt.textContent = 'Enter password to enable hacks:';
        prompt.style.color = '#ccc';
        prompt.style.marginBottom = '15px';

        const input = document.createElement('input');
        input.type = 'password';
        input.placeholder = 'Password';
        input.style.padding = '10px';
        input.style.width = '200px';
        input.style.marginBottom = '15px';
        input.style.borderRadius = '5px';
        input.style.border = 'none';

        const button = document.createElement('button');
        button.textContent = 'Enable';
        button.style.padding = '10px 20px';
        button.style.backgroundColor = '#4CAF50';
        button.style.color = 'white';
        button.style.border = 'none';
        button.style.borderRadius = '5px';
        button.style.cursor = 'pointer';

        button.addEventListener('click', () => {
            if (input.value === PASSWORD) {
                isEnabled = true;
                document.body.removeChild(overlay);
                initializeUI();
            } else {
                input.style.backgroundColor = '#ff4d4d';
                setTimeout(() => {
                    input.style.backgroundColor = 'white';
                }, 500);
            }
        });

        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') button.click();
        });

        dialog.appendChild(title);
        dialog.appendChild(prompt);
        dialog.appendChild(input);
        dialog.appendChild(button);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);
        input.focus();
    }

    function FindByAttributeValue(attribute, value, element_type) {
        element_type = element_type || "*";
        var All = document.getElementsByTagName(element_type);
        for (var i = 0; i < All.length; i++) {
            if (All[i].getAttribute(attribute) == value) { 
                return All[i]; 
            }
        }
    }

    function sanitizeInput(val) {
        val = val.trim();
        if (val.indexOf("https//") === 0) {
            val = val.replace("https//", "https://");
        }
        if (/^https?:\/\//i.test(val)) {
            var parts = val.replace(/^https?:\/\//i, '').split('/');
            return parts.filter(Boolean).pop();
        }
        return val;
    }

    function isValidGameId(str) {
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        return uuidPattern.test(str);
    }

    function updateQuestionsList(questionsData) {
        questionList.innerHTML = '';
        
        if (!questionsData || questionsData.length === 0) {
            questionList.appendChild(noQuestionsMsg);
            return;
        }
        
        let validQuestionsCount = 0;
        
        questionsData.forEach((question, index) => {
            if ((!question.question || question.question === '[No question text]') && 
                (!question.choices || question.choices.length === 0)) {
                return;
            }
            
            validQuestionsCount++;
            
            const questionItem = document.createElement('div');
            questionItem.className = 'question-item';
            questionItem.style.marginBottom = '8px';
            questionItem.style.borderRadius = '3px';
            questionItem.style.overflow = 'hidden';
            questionItem.style.border = '1px solid #444';
            
            const questionHeader = document.createElement('div');
            questionHeader.className = 'question-header';
            questionHeader.style.padding = '8px 10px';
            questionHeader.style.backgroundColor = '#333';
            questionHeader.style.display = 'flex';
            questionHeader.style.alignItems = 'center';
            questionHeader.style.cursor = 'pointer';
            questionHeader.style.position = 'relative';
            
            const questionBadge = document.createElement('div');
            questionBadge.style.backgroundColor = '#555';
            questionBadge.style.color = 'white';
            questionBadge.style.borderRadius = '3px';
            questionBadge.style.padding = '2px 5px';
            questionBadge.style.fontSize = '0.7em';
            questionBadge.style.marginRight = '8px';
            questionBadge.style.minWidth = '18px';
            questionBadge.style.textAlign = 'center';
            questionBadge.textContent = `${index + 1}`;
            questionHeader.appendChild(questionBadge);
            
            const questionText = document.createElement('div');
            questionText.style.flex = '1';
            questionText.style.fontSize = '0.85em';
            questionText.style.color = 'white';
            questionText.style.fontWeight = 'bold';
            questionText.style.overflow = 'hidden';
            questionText.style.textOverflow = 'ellipsis';
            questionText.style.whiteSpace = 'nowrap';
            questionText.innerHTML = question.question || '[No question text]';
            questionHeader.appendChild(questionText);
            
            const toggleArrow = document.createElement('div');
            toggleArrow.style.marginLeft = '10px';
            toggleArrow.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
            toggleArrow.style.color = '#999';
            toggleArrow.style.transition = 'transform 0.3s';
            questionHeader.appendChild(toggleArrow);
            
            questionItem.appendChild(questionHeader);
            
            const contentContainer = document.createElement('div');
            contentContainer.className = 'question-content';
            contentContainer.style.maxHeight = '0';
            contentContainer.style.overflow = 'hidden';
            contentContainer.style.transition = 'max-height 0.3s ease-out';
            contentContainer.style.backgroundColor = '#2a2a2a';
            contentContainer.style.borderTop = '1px solid #444';
            contentContainer.style.padding = '0 10px';
            
            const fullQuestion = document.createElement('div');
            fullQuestion.style.padding = '10px 0';
            fullQuestion.style.color = 'white';
            fullQuestion.style.fontSize = '0.85em';
            fullQuestion.style.borderBottom = '1px dashed #444';
            fullQuestion.innerHTML = question.question || '[No question text]';
            contentContainer.appendChild(fullQuestion);
            
            const answersSection = document.createElement('div');
            answersSection.style.padding = '10px 0';
            
            if (question.choices && question.choices.length > 0) {
                const answersTitle = document.createElement('div');
                answersTitle.style.fontWeight = 'bold';
                answersTitle.style.fontSize = '0.8em';
                answersTitle.style.color = '#ccc';
                answersTitle.style.marginBottom = '5px';
                answersTitle.textContent = 'Answers:';
                answersSection.appendChild(answersTitle);
                
                const answersGrid = document.createElement('div');
                answersGrid.style.display = 'grid';
                answersGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(45%, 1fr))';
                answersGrid.style.gap = '5px';
                
                question.choices.forEach((choice, choiceIndex) => {
                    const answerItem = document.createElement('div');
                    answerItem.style.display = 'flex';
                    answerItem.style.alignItems = 'center';
                    answerItem.style.padding = '5px';
                    answerItem.style.backgroundColor = choice.correct ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 255, 255, 0.05)';
                    answerItem.style.borderRadius = '3px';
                    answerItem.style.border = choice.correct ? '1px solid rgba(76, 175, 80, 0.3)' : '1px solid rgba(255, 255, 255, 0.1)';
                    answerItem.style.minHeight = '26px';
                    
                    const answerIcon = document.createElement('div');
                    if (choice.correct) {
                        answerIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
                    } else {
                        answerIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#999" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle></svg>';
                    }
                    answerIcon.style.marginRight = '5px';
                    answerIcon.style.display = 'flex';
                    answerIcon.style.alignItems = 'center';
                    answerIcon.style.justifyContent = 'center';
                    answerItem.appendChild(answerIcon);
                    
                    const answerText = document.createElement('div');
                    answerText.style.fontSize = '0.8em';
                    answerText.style.color = choice.correct ? '#4CAF50' : '#fff';
                    answerText.style.flex = '1';
                    answerText.style.overflow = 'hidden';
                    answerText.style.textOverflow = 'ellipsis';
                    answerText.style.lineHeight = '1.4';
                    answerText.style.display = 'flex';
                    answerText.style.alignItems = 'center';
                    answerText.innerHTML = choice.answer || '[No answer text]';
                    answerItem.appendChild(answerText);
                    
                    answersGrid.appendChild(answerItem);
                });
                
                answersSection.appendChild(answersGrid);
            } else {
                const noChoices = document.createElement('p');
                noChoices.textContent = 'No answer choices available';
                noChoices.style.color = '#999';
                noChoices.style.fontStyle = 'italic';
                noChoices.style.fontSize = '0.8em';
                answersSection.appendChild(noChoices);
            }
            
            contentContainer.appendChild(answersSection);
            questionItem.appendChild(contentContainer);
            
            let isExpanded = false;
            
            questionHeader.addEventListener('click', () => {
                isExpanded = !isExpanded;
                
                if (isExpanded) {
                    contentContainer.style.maxHeight = '500px';
                    contentContainer.style.padding = '0 10px';
                    toggleArrow.querySelector('svg').style.transform = 'rotate(180deg)';
                    questionHeader.style.backgroundColor = '#3c3c3c';
                } else {
                    contentContainer.style.maxHeight = '0';
                    contentContainer.style.padding = '0 10px';
                    toggleArrow.querySelector('svg').style.transform = 'rotate(0deg)';
                    questionHeader.style.backgroundColor = '#333';
                }
            });
            
            questionHeader.addEventListener('mouseover', () => {
                if (!isExpanded) {
                    questionHeader.style.backgroundColor = '#3a3a3a';
                }
            });
            
            questionHeader.addEventListener('mouseout', () => {
                if (!isExpanded) {
                    questionHeader.style.backgroundColor = '#333';
                }
            });
            
            questionList.appendChild(questionItem);
        });
        
        if (validQuestionsCount === 0) {
            questionList.appendChild(noQuestionsMsg);
        }
    }
    
    function resetUI(restoreLastValidID = false) {
        inputBox.value = restoreLastValidID && lastValidQuizID ? lastValidQuizID : "";
        inputBox.style.backgroundColor = '#333333';
        dropdown.style.display = 'none';
        dropdownCloseButton.style.display = 'none';
        
        if (restoreLastValidID && lastValidQuizID) {
            handleInputChange();
            return;
        }
        
        questions = [];
        info.numQuestions = 0;
        info.questionNum = -1;
        info.lastAnsweredQuestion = -1;
        questionsLabel.textContent = 'Question 0 / ?';
        
        updateQuestionsList([]);
        
        lastKnownPin = null;
        gamePinLabel.textContent = 'None';
        gamePinBox.removeAttribute('data-pin');
        gamePinBox.removeAttribute('data-has-pin');
        gamePinBox.style.cursor = 'default';
        copyIcon.style.display = 'none';
    }

    // --- UI CREATION ---
    function initializeUI() {
        const uiElement = document.createElement('div');
        uiElement.className = 'floating-ui';
        uiElement.style.position = 'fixed';
        uiElement.style.top = '5%';
        uiElement.style.left = '5%';
        uiElement.style.width = '350px';
        uiElement.style.maxWidth = '90vw';
        uiElement.style.height = 'auto';
        uiElement.style.maxHeight = '90vh';
        uiElement.style.overflowY = 'auto';
        uiElement.style.backgroundColor = '#1e1e1e';
        uiElement.style.borderRadius = '10px';
        uiElement.style.boxShadow = '0px 0px 10px 0px rgba(0, 0, 0, 0.5)';
        uiElement.style.zIndex = '9999';
        uiElement.style.fontSize = '16px';

        const handle = document.createElement('div');
        handle.className = 'handle';
        handle.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        handle.style.fontSize = '1em';
        handle.style.color = '#ffffff';
        handle.style.width = '100%';
        handle.style.height = '40px';
        handle.style.backgroundColor = '#2c2c2c';
        handle.style.borderRadius = '10px 10px 0 0';
        handle.style.cursor = 'grab';
        handle.style.textAlign = 'left';
        handle.style.paddingLeft = '15px';
        handle.style.lineHeight = '40px';
        handle.style.boxSizing = 'border-box';
        handle.style.display = 'flex';
        handle.style.alignItems = 'center';
        handle.style.position = 'sticky';
        handle.style.top = '0';
        handle.style.zIndex = '10001';

        const kahootIcon = document.createElement('img');
        kahootIcon.src = 'https://icons.iconarchive.com/icons/simpleicons-team/simple/256/kahoot-icon.png';
        kahootIcon.style.height = '22px';
        kahootIcon.style.width = '22px';
        kahootIcon.style.marginRight = '8px';
        kahootIcon.style.filter = 'brightness(0) invert(1)';
        handle.appendChild(kahootIcon);

        const appTitle = document.createElement('span');
        appTitle.textContent = 'KaHoax Enhanced';
        appTitle.style.color = 'white';
        handle.appendChild(appTitle);

        const versionSpan = document.createElement('span');
        versionSpan.textContent = 'v' + Version;
        versionSpan.style.fontSize = '0.8em';
        versionSpan.style.opacity = '0.7';
        versionSpan.style.marginLeft = '5px';
        appTitle.appendChild(versionSpan);

        uiElement.appendChild(handle);

        const closeButton = document.createElement('div');
        closeButton.className = 'close-button';
        closeButton.textContent = '✕';
        closeButton.style.position = 'absolute';
        closeButton.style.top = '0';
        closeButton.style.right = '0';
        closeButton.style.width = '40px';
        closeButton.style.height = '40px';
        closeButton.style.backgroundColor = '#ff4d4d';
        closeButton.style.color = 'white';
        closeButton.style.borderRadius = '0 10px 0 0';
        closeButton.style.display = 'flex';
        closeButton.style.justifyContent = 'center';
        closeButton.style.alignItems = 'center';
        closeButton.style.cursor = 'pointer';
        closeButton.style.fontSize = '1em';
        handle.appendChild(closeButton);

        const minimizeButton = document.createElement('div');
        minimizeButton.className = 'minimize-button';
        minimizeButton.textContent = '─';
        minimizeButton.style.color = 'white';
        minimizeButton.style.position = 'absolute';
        minimizeButton.style.top = '0';
        minimizeButton.style.right = '40px';
        minimizeButton.style.width = '40px';
        minimizeButton.style.height = '40px';
        minimizeButton.style.backgroundColor = '#555555';
        minimizeButton.style.display = 'flex';
        minimizeButton.style.justifyContent = 'center';
        minimizeButton.style.alignItems = 'center';
        minimizeButton.style.cursor = 'pointer';
        minimizeButton.style.fontSize = '1em';
        handle.appendChild(minimizeButton);

        // Hide button
        const hideButton = document.createElement('div');
        hideButton.className = 'hide-button';
        hideButton.textContent = '⊗';
        hideButton.title = 'Press H to hide/show (Hotkey)';
        hideButton.style.color = 'white';
        hideButton.style.position = 'absolute';
        hideButton.style.top = '0';
        hideButton.style.right = '80px';
        hideButton.style.width = '40px';
        hideButton.style.height = '40px';
        hideButton.style.backgroundColor = '#FF9800';
        hideButton.style.display = 'flex';
        hideButton.style.justifyContent = 'center';
        hideButton.style.alignItems = 'center';
        hideButton.style.cursor = 'pointer';
        hideButton.style.fontSize = '1em';
        handle.appendChild(hideButton);

        // QUIZ ID/NAME
        const headerText = document.createElement('h2');
        headerText.textContent = 'QUIZ ID or NAME';
        headerText.style.display = 'block';
        headerText.style.margin = '15px 0';
        headerText.style.textAlign = 'center';
        headerText.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        headerText.style.fontSize = '1.25em';
        headerText.style.color = 'white';
        headerText.style.textShadow = '0 0 5px rgba(0, 0, 0, 0.5)';
        uiElement.appendChild(headerText);

        const inputContainer = document.createElement('div');
        inputContainer.style.display = 'flex';
        inputContainer.style.flexDirection = 'column';
        inputContainer.style.alignItems = 'center';
        inputContainer.style.position = 'relative';
        inputContainer.style.width = '90%';
        inputContainer.style.margin = '0 auto 15px auto';

        const inputBox = document.createElement('input');
        inputBox.type = 'text';
        inputBox.style.color = '#ffffff';
        inputBox.placeholder = 'Quiz Id or search for the Quiz here...';
        inputBox.style.width = '100%';
        inputBox.style.height = '35px';
        inputBox.style.margin = '0';
        inputBox.style.padding = '0 10px';
        inputBox.style.border = '1px solid #444444';
        inputBox.style.borderRadius = '10px';
        inputBox.style.outline = 'none';
        inputBox.style.textAlign = 'center';
        inputBox.style.fontSize = '0.9em';
        inputBox.style.backgroundColor = '#333333';
        inputBox.style.boxSizing = 'border-box';
        inputContainer.appendChild(inputBox);

        inputBox.addEventListener('input', function() {
            if (inputBox.value.trim() === "") {
                resetUI();
            }
        });

        const buttonContainer = document.createElement('div');
        buttonContainer.style.display = 'flex';
        buttonContainer.style.width = '100%';
        buttonContainer.style.marginTop = '10px';
        buttonContainer.style.gap = '8px';
        buttonContainer.style.justifyContent = 'space-between';
        
        // Kahoot button
        const kahootButton = document.createElement('button');
        kahootButton.style.width = '35px';
        kahootButton.style.height = '35px';
        kahootButton.style.backgroundColor = '#6c757d';
        kahootButton.style.color = 'white';
        kahootButton.style.border = 'none';
        kahootButton.style.borderRadius = '5px';
        kahootButton.style.cursor = 'pointer';
        kahootButton.style.display = 'flex';
        kahootButton.style.justifyContent = 'center';
        kahootButton.style.alignItems = 'center';
        kahootButton.style.transition = 'background-color 0.3s';
        kahootButton.title = 'Open quiz on Kahoot';
        
        const kahootButtonIcon = document.createElement('img');
        kahootButtonIcon.src = 'https://icons.iconarchive.com/icons/simpleicons-team/simple/256/kahoot-icon.png';
        kahootButtonIcon.style.height = '20px';
        kahootButtonIcon.style.width = '20px';
        kahootButtonIcon.style.filter = 'brightness(0) invert(1)';
        kahootButton.appendChild(kahootButtonIcon);
        
        kahootButton.addEventListener('click', () => {
            if (lastValidQuizID) {
                window.open(`https://create.kahoot.it/details/${lastValidQuizID}`, '_blank');
                const originalColor = kahootButton.style.backgroundColor;
                kahootButton.style.backgroundColor = '#4CAF50';
                setTimeout(() => {
                    kahootButton.style.backgroundColor = originalColor;
                }, 500);
            } else {
                kahootButton.style.backgroundColor = '#F44336';
                setTimeout(() => {
                    kahootButton.style.backgroundColor = '#6c757d';
                }, 500);
            }
        });
        
        kahootButton.addEventListener('mouseover', () => {
            kahootButton.style.backgroundColor = '#5a6268';
        });
        
        kahootButton.addEventListener('mouseout', () => {
            kahootButton.style.backgroundColor = '#6c757d';
        });
        
        buttonContainer.appendChild(kahootButton);
        
        // Enter button
        const enterButton = document.createElement('button');
        enterButton.textContent = 'Enter';
        enterButton.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif'; 
        enterButton.style.flexGrow = '1';
        enterButton.style.height = '35px';
        enterButton.style.fontSize = '0.9em';
        enterButton.style.cursor = 'pointer';
        enterButton.style.backgroundColor = '#6c757d';
        enterButton.style.color = 'white';
        enterButton.style.border = 'none';
        enterButton.style.borderRadius = '5px';
        enterButton.style.padding = '8px';
        enterButton.style.transition = 'background-color 0.3s';
        enterButton.addEventListener('click', handleInputChange);
        enterButton.addEventListener('mouseover', () => {
            enterButton.style.backgroundColor = '#5a6268';
        });
        enterButton.addEventListener('mouseout', () => {
            enterButton.style.backgroundColor = '#6c757d';
        });
        buttonContainer.appendChild(enterButton);
        
        // Copy button
        const copyButton = document.createElement('button');
        copyButton.style.width = '35px';
        copyButton.style.height = '35px';
        copyButton.style.backgroundColor = '#6c757d';
        copyButton.style.color = 'white';
        copyButton.style.border = 'none';
        copyButton.style.borderRadius = '5px';
        copyButton.style.cursor = 'pointer';
        copyButton.style.display = 'flex';
        copyButton.style.justifyContent = 'center';
        copyButton.style.alignItems = 'center';
        copyButton.style.transition = 'background-color 0.3s';
        copyButton.title = 'Copy verified Quiz ID';
        copyButton.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
        `;
        
        copyButton.addEventListener('click', () => {
            if (lastValidQuizID) {
                navigator.clipboard.writeText(lastValidQuizID).then(() => {
                    const originalColor = copyButton.style.backgroundColor;
                    copyButton.style.backgroundColor = '#4CAF50';
                    setTimeout(() => {
                        copyButton.style.backgroundColor = originalColor;
                    }, 500);
                });
            }
        });
        
        copyButton.addEventListener('mouseover', () => {
            copyButton.style.backgroundColor = '#5a6268';
        });
        
        copyButton.addEventListener('mouseout', () => {
            copyButton.style.backgroundColor = '#6c757d';
        });
        
        buttonContainer.appendChild(copyButton);
        
        // Paste button
        const pasteButton = document.createElement('button');
        pasteButton.style.width = '35px';
        pasteButton.style.height = '35px';
        pasteButton.style.backgroundColor = '#6c757d';
        pasteButton.style.color = 'white';
        pasteButton.style.border = 'none';
        pasteButton.style.borderRadius = '5px';
        pasteButton.style.cursor = 'pointer';
        pasteButton.style.display = 'flex';
        pasteButton.style.justifyContent = 'center';
        pasteButton.style.alignItems = 'center';
        pasteButton.style.transition = 'background-color 0.3s';
        pasteButton.title = 'Paste from clipboard';
        pasteButton.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                <path d="M9 12h6"></path>
                <path d="M12 9v6"></path>
            </svg>
        `;
        
        pasteButton.addEventListener('click', () => {
            navigator.clipboard.readText()
                .then(text => {
                    const cleanedText = text.trim();
                    console.clear(); // Auto clear console when pasted
                    
                    if (isValidGameId(cleanedText)) {
                        inputBox.value = cleanedText;
                        const originalColor = pasteButton.style.backgroundColor;
                        pasteButton.style.backgroundColor = '#4CAF50';
                        setTimeout(() => {
                            pasteButton.style.backgroundColor = originalColor;
                        }, 500);
                    } else {
                        pasteButton.style.backgroundColor = '#F44336';
                        setTimeout(() => {
                            pasteButton.style.backgroundColor = '#6c757d';
                        }, 500);
                    }
                })
                .catch(err => {
                    console.error('Failed to read clipboard: ', err);
                    pasteButton.style.backgroundColor = '#F44336';
                    setTimeout(() => {
                        pasteButton.style.backgroundColor = '#6c757d';
                    }, 500);
                });
        });
        
        pasteButton.addEventListener('mouseover', () => {
            pasteButton.style.backgroundColor = '#5a6268';
        });
        
        pasteButton.addEventListener('mouseout', () => {
            pasteButton.style.backgroundColor = '#6c757d';
        });
        
        buttonContainer.appendChild(pasteButton);
        
        inputContainer.appendChild(buttonContainer);

        // Dropdown for suggestions
        const dropdown = document.createElement('div');
        dropdown.style.position = 'absolute';
        dropdown.style.top = 'calc(100% + 5px)';
        dropdown.style.left = '0';
        dropdown.style.width = '100%';
        dropdown.style.backgroundColor = '#2c2c2c';
        dropdown.style.border = '1px solid #444444';
        dropdown.style.borderRadius = '10px';
        dropdown.style.zIndex = '10000';
        dropdown.style.maxHeight = '300px';
        dropdown.style.overflowY = 'auto';
        dropdown.style.display = 'none';
        dropdown.style.boxSizing = 'border-box';
        dropdown.style.maxHeight = 'min(300px, calc(90vh - 100% - 20px))';
        inputContainer.appendChild(dropdown);

        const dropdownHeader = document.createElement('div');
        dropdownHeader.style.position = 'sticky';
        dropdownHeader.style.top = '0';
        dropdownHeader.style.width = '100%';
        dropdownHeader.style.backgroundColor = '#333';
        dropdownHeader.style.padding = '8px 0';
        dropdownHeader.style.textAlign = 'right';
        dropdownHeader.style.marginBottom = '5px';
        dropdownHeader.style.zIndex = '10002';
        dropdownHeader.style.boxSizing = 'border-box';

        const dropdownCloseButton = document.createElement('button');
        dropdownCloseButton.textContent = 'X';
        dropdownCloseButton.style.width = '25px';
        dropdownCloseButton.style.height = '25px';
        dropdownCloseButton.style.backgroundColor = 'red';
        dropdownCloseButton.style.color = 'white';
        dropdownCloseButton.style.border = 'none';
        dropdownCloseButton.style.borderRadius = '50%';
        dropdownCloseButton.style.cursor = 'pointer';
        dropdownCloseButton.style.fontSize = '0.8em';
        dropdownCloseButton.style.display = 'none';
        dropdownCloseButton.style.marginRight = '10px';
        dropdownCloseButton.addEventListener('click', function() {
            resetUI(true);
        });
        dropdownHeader.appendChild(dropdownCloseButton);
        dropdown.appendChild(dropdownHeader);

        uiElement.appendChild(inputContainer);

        // ANSWERING
        const header3 = document.createElement('h2');
        header3.textContent = 'ANSWERING';
        header3.style.display = 'block';
        header3.style.margin = '15px 0';
        header3.style.textAlign = 'center';
        header3.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        header3.style.fontSize = '1.25em';
        header3.style.color = 'white';
        header3.style.textShadow = '0 0 5px rgba(0, 0, 0, 0.5)';
        uiElement.appendChild(header3);

        const answeringContainer = document.createElement('div');
        answeringContainer.style.display = 'flex';
        answeringContainer.style.flexDirection = 'column';
        answeringContainer.style.alignItems = 'center';
        answeringContainer.style.margin = '15px auto';
        answeringContainer.style.width = '90%';
        uiElement.appendChild(answeringContainer);

        // Toggle switches container
        const togglesContainer = document.createElement('div');
        togglesContainer.style.display = 'flex';
        togglesContainer.style.flexDirection = 'column';
        togglesContainer.style.gap = '10px';
        togglesContainer.style.width = '100%';
        togglesContainer.style.marginBottom = '15px';
        answeringContainer.appendChild(togglesContainer);

        // Auto Answer
        const autoContainer = document.createElement('div');
        autoContainer.style.display = 'flex';
        autoContainer.style.alignItems = 'center';
        autoContainer.style.gap = '10px';
        
        const autoAnswerLabel = document.createElement('span');
        autoAnswerLabel.textContent = 'Auto Answer';
        autoAnswerLabel.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        autoAnswerLabel.style.fontSize = '0.9em';
        autoAnswerLabel.style.color = 'white';
        autoContainer.appendChild(autoAnswerLabel);

        const autoAnswerSwitch = document.createElement('label');
        autoAnswerSwitch.className = 'switch';
        autoAnswerSwitch.style.position = 'relative';
        autoAnswerSwitch.style.display = 'inline-block';
        autoAnswerSwitch.style.width = '40px';
        autoAnswerSwitch.style.height = '20px';
        autoAnswerSwitch.style.marginLeft = '5px';
        autoContainer.appendChild(autoAnswerSwitch);

        const autoAnswerInput = document.createElement('input');
        autoAnswerInput.type = 'checkbox';
        autoAnswerInput.style.opacity = '0';
        autoAnswerInput.style.width = '0';
        autoAnswerInput.style.height = '0';
        autoAnswerInput.addEventListener('change', function() {
            autoAnswer = this.checked;
            info.ILSetQuestion = info.questionNum;
        });
        autoAnswerSwitch.appendChild(autoAnswerInput);

        const autoAnswerSlider = document.createElement('span');
        autoAnswerSlider.className = 'slider';
        autoAnswerSlider.style.position = 'absolute';
        autoAnswerSlider.style.cursor = 'pointer';
        autoAnswerSlider.style.top = '0';
        autoAnswerSlider.style.left = '0';
        autoAnswerSlider.style.right = '0';
        autoAnswerSlider.style.bottom = '0';
        autoAnswerSlider.style.backgroundColor = '#888888';
        autoAnswerSlider.style.transition = '0.4s';
        autoAnswerSlider.style.borderRadius = '10px';
        autoAnswerSwitch.appendChild(autoAnswerSlider);

        const autoAnswerButton = document.createElement('span');
        autoAnswerButton.style.position = 'absolute';
        autoAnswerButton.style.content = '""';
        autoAnswerButton.style.height = '16px';
        autoAnswerButton.style.width = '16px';
        autoAnswerButton.style.left = '2px';
        autoAnswerButton.style.bottom = '2px';
        autoAnswerButton.style.backgroundColor = '#ffffff';
        autoAnswerButton.style.transition = '0.4s';
        autoAnswerButton.style.borderRadius = '50%';
        autoAnswerSlider.appendChild(autoAnswerButton);
        
        autoAnswerInput.addEventListener('change', function() {
            if(this.checked) {
                autoAnswerButton.style.transform = 'translateX(20px)';
                autoAnswerSlider.style.backgroundColor = '#4CAF50';
            } else {
                autoAnswerButton.style.transform = 'translateX(0)';
                autoAnswerSlider.style.backgroundColor = '#888888';
            }
        });

        togglesContainer.appendChild(autoContainer);

        // Show Answers
        const showContainer = document.createElement('div');
        showContainer.style.display = 'flex';
        showContainer.style.alignItems = 'center';
        showContainer.style.gap = '10px';
        
        const showAnswersLabel = document.createElement('span');
        showAnswersLabel.textContent = 'Show Answers';
        showAnswersLabel.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        showAnswersLabel.style.fontSize = '0.9em';
        showAnswersLabel.style.color = 'white';
        showContainer.appendChild(showAnswersLabel);

        const showAnswersSwitch = document.createElement('label');
        showAnswersSwitch.className = 'switch';
        showAnswersSwitch.style.position = 'relative';
        showAnswersSwitch.style.display = 'inline-block';
        showAnswersSwitch.style.width = '40px';
        showAnswersSwitch.style.height = '20px';
        showAnswersSwitch.style.marginLeft = '5px';
        showContainer.appendChild(showAnswersSwitch);

        const showAnswersInput = document.createElement('input');
        showAnswersInput.type = 'checkbox';
        showAnswersInput.style.opacity = '0';
        showAnswersInput.style.width = '0';
        showAnswersInput.style.height = '0';
        showAnswersInput.addEventListener('change', function() {
            showAnswers = this.checked;
        });
        showAnswersSwitch.appendChild(showAnswersInput);

        const showAnswersSlider = document.createElement('span');
        showAnswersSlider.className = 'slider';
        showAnswersSlider.style.position = 'absolute';
        showAnswersSlider.style.cursor = 'pointer';
        showAnswersSlider.style.top = '0';
        showAnswersSlider.style.left = '0';
        showAnswersSlider.style.right = '0';
        showAnswersSlider.style.bottom = '0';
        showAnswersSlider.style.backgroundColor = '#888888';
        showAnswersSlider.style.transition = '0.4s';
        showAnswersSlider.style.borderRadius = '20px';
        showAnswersSwitch.appendChild(showAnswersSlider);

        const showAnswersButton = document.createElement('span');
        showAnswersButton.style.position = 'absolute';
        showAnswersButton.style.content = '""';
        showAnswersButton.style.height = '16px';
        showAnswersButton.style.width = '16px';
        showAnswersButton.style.left = '2px';
        showAnswersButton.style.bottom = '2px';
        showAnswersButton.style.backgroundColor = '#ffffff';
        showAnswersButton.style.transition = '0.4s';
        showAnswersButton.style.borderRadius = '50%';
        showAnswersSlider.appendChild(showAnswersButton);
        
        showAnswersInput.addEventListener('change', function() {
            if(this.checked) {
                showAnswersButton.style.transform = 'translateX(20px)';
                showAnswersSlider.style.backgroundColor = '#4CAF50';
            } else {
                showAnswersButton.style.transform = 'translateX(0)';
                showAnswersSlider.style.backgroundColor = '#888888';
            }
        });

        togglesContainer.appendChild(showContainer);

        // Score Answer Mode (NEW)
        const scoreContainer = document.createElement('div');
        scoreContainer.style.display = 'flex';
        scoreContainer.style.alignItems = 'center';
        scoreContainer.style.gap = '10px';
        
        const scoreLabel = document.createElement('span');
        scoreLabel.textContent = 'Score Answer';
        scoreLabel.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        scoreLabel.style.fontSize = '0.9em';
        scoreLabel.style.color = 'white';
        scoreContainer.appendChild(scoreLabel);

        const scoreSwitch = document.createElement('label');
        scoreSwitch.className = 'switch';
        scoreSwitch.style.position = 'relative';
        scoreSwitch.style.display = 'inline-block';
        scoreSwitch.style.width = '40px';
        scoreSwitch.style.height = '20px';
        scoreSwitch.style.marginLeft = '5px';
        scoreContainer.appendChild(scoreSwitch);

        const scoreInput = document.createElement('input');
        scoreInput.type = 'checkbox';
        scoreInput.style.opacity = '0';
        scoreInput.style.width = '0';
        scoreInput.style.height = '0';
        scoreInput.addEventListener('change', function() {
            scoreAnswerMode = this.checked;
        });
        scoreSwitch.appendChild(scoreInput);

        const scoreSlider = document.createElement('span');
        scoreSlider.className = 'slider';
        scoreSlider.style.position = 'absolute';
        scoreSlider.style.cursor = 'pointer';
        scoreSlider.style.top = '0';
        scoreSlider.style.left = '0';
        scoreSlider.style.right = '0';
        scoreSlider.style.bottom = '0';
        scoreSlider.style.backgroundColor = '#888888';
        scoreSlider.style.transition = '0.4s';
        scoreSlider.style.borderRadius = '20px';
        scoreSwitch.appendChild(scoreSlider);

        const scoreButton = document.createElement('span');
        scoreButton.style.position = 'absolute';
        scoreButton.style.content = '""';
        scoreButton.style.height = '16px';
        scoreButton.style.width = '16px';
        scoreButton.style.left = '2px';
        scoreButton.style.bottom = '2px';
        scoreButton.style.backgroundColor = '#ffffff';
        scoreButton.style.transition = '0.4s';
        scoreButton.style.borderRadius = '50%';
        scoreSlider.appendChild(scoreButton);
        
        scoreInput.addEventListener('change', function() {
            if(this.checked) {
                scoreButton.style.transform = 'translateX(20px)';
                scoreSlider.style.backgroundColor = '#2196F3';
            } else {
                scoreButton.style.transform = 'translateX(0)';
                scoreSlider.style.backgroundColor = '#888888';
            }
        });

        togglesContainer.appendChild(scoreContainer);

        // Points per Question slider
        const sliderContainer = document.createElement('div');
        sliderContainer.style.width = '100%';
        sliderContainer.style.margin = '0 auto';
        sliderContainer.style.display = 'flex';
        sliderContainer.style.flexDirection = 'column';
        sliderContainer.style.alignItems = 'center';
        sliderContainer.style.justifyContent = 'center';

        const pointsLabel = document.createElement('span');
        pointsLabel.textContent = 'Points per Question: ~900';
        pointsLabel.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        pointsLabel.style.fontSize = '0.9em';
        pointsLabel.style.margin = '0 0 10px 0';
        pointsLabel.style.color = 'white';
        sliderContainer.appendChild(pointsLabel);

        const pointsSlider = document.createElement('input');
        pointsSlider.type = 'range';
        pointsSlider.min = '500';
        pointsSlider.max = '1000';
        pointsSlider.value = '900';
        pointsSlider.style.width = '100%';
        pointsSlider.style.height = '10px';
        pointsSlider.style.border = 'none';
        pointsSlider.style.outline = 'none';
        pointsSlider.style.cursor = 'pointer';
        pointsSlider.className = 'custom-slider';
        sliderContainer.appendChild(pointsSlider);

        pointsSlider.addEventListener('input', () => {
            const points = +pointsSlider.value;
            PPT = points;
            pointsLabel.textContent = 'Points per Question: ~' + points;
        });

        answeringContainer.appendChild(sliderContainer);

        // CSS for slider
        const sliderStyle = document.createElement('style');
        sliderStyle.textContent = `
        .custom-slider {
            -webkit-appearance: none;
            height: 8px;
            background: #444444;
            border-radius: 4px;
            outline: none;
        }
        .custom-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 18px;
            height: 18px;
            background-color: #ffffff;
            border-radius: 50%;
            cursor: pointer;
            margin-top: -5px;
        }
        .custom-slider::-moz-range-thumb {
            width: 18px;
            height: 18px;
            background-color: #ffffff;
            border-radius: 50%;
            cursor: pointer;
        }
        `;
        document.head.appendChild(sliderStyle);

        // INFO
        const header4 = document.createElement('h2');
        header4.textContent = 'INFO';
        header4.style.display = 'block';
        header4.style.margin = '15px 0';
        header4.style.textAlign = 'center';
        header4.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        header4.style.fontSize = '1.25em';
        header4.style.color = 'white';
        header4.style.textShadow = '0 0 5px rgba(0, 0, 0, 0.5)';
        uiElement.appendChild(header4);

        const questionsLabel = document.createElement('span');
        questionsLabel.textContent = 'Question 0 / ?';
        questionsLabel.style.display = 'block';
        questionsLabel.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        questionsLabel.style.fontSize = '0.9em';
        questionsLabel.style.textAlign = 'center';
        questionsLabel.style.margin = '10px 0 5px 0';
        questionsLabel.style.color = 'white';
        uiElement.appendChild(questionsLabel);
        
        // Game PIN container
        const gamePinContainer = document.createElement('div');
        gamePinContainer.style.display = 'flex';
        gamePinContainer.style.flexDirection = 'row';
        gamePinContainer.style.alignItems = 'center';
        gamePinContainer.style.justifyContent = 'center';
        gamePinContainer.style.margin = '0 0 8px 0';
        gamePinContainer.style.width = '100%';
        gamePinContainer.style.gap = '6px';
        
        // All Questions browser section
        const allQuestionsContainer = document.createElement('div');
        allQuestionsContainer.style.display = 'flex';
        allQuestionsContainer.style.flexDirection = 'column';
        allQuestionsContainer.style.width = '90%';
        allQuestionsContainer.style.margin = '0 auto 10px auto';
        allQuestionsContainer.style.overflow = 'hidden';
        
        // Header row with toggle
        const allQuestionsHeader = document.createElement('div');
        allQuestionsHeader.style.display = 'flex';
        allQuestionsHeader.style.alignItems = 'center';
        allQuestionsHeader.style.padding = '8px 10px';
        allQuestionsHeader.style.cursor = 'pointer';
        allQuestionsHeader.style.backgroundColor = '#2c2c2c';
        allQuestionsHeader.style.borderRadius = '5px';
        allQuestionsHeader.style.border = '1px solid #444';
        allQuestionsHeader.style.transition = 'background-color 0.2s';
        allQuestionsHeader.style.marginBottom = '0';
        
        // Arrow icon
        const arrowIcon = document.createElement('span');
        arrowIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
        arrowIcon.style.display = 'inline-block';
        arrowIcon.style.marginRight = '8px';
        arrowIcon.style.transition = 'transform 0.3s';
        arrowIcon.style.color = '#999';
        
        // Header text
        const allQuestionsText = document.createElement('span');
        allQuestionsText.textContent = 'All Questions';
        allQuestionsText.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        allQuestionsText.style.color = 'white';
        allQuestionsText.style.fontSize = '0.9em';
        
        allQuestionsHeader.appendChild(arrowIcon);
        allQuestionsHeader.appendChild(allQuestionsText);
        allQuestionsContainer.appendChild(allQuestionsHeader);
        
        // Questions content
        const questionsContent = document.createElement('div');
        questionsContent.style.maxHeight = '0';
        questionsContent.style.overflow = 'hidden';
        questionsContent.style.transition = 'max-height 0.3s ease-out';
        questionsContent.style.backgroundColor = '#2a2a2a';
        questionsContent.style.borderRadius = '5px';
        questionsContent.style.marginTop = '5px';
        questionsContent.style.padding = '0';
        questionsContent.style.border = 'none';
        questionsContent.style.display = 'none';
        
        // Question list container
        const questionList = document.createElement('div');
        questionList.className = 'question-list';
        questionList.style.fontSize = '0.8em';
        questionList.style.padding = '8px 5px';
        questionList.style.color = '#ffffff';
        questionList.style.maxHeight = '300px';
        questionList.style.overflowY = 'auto';
        
        questionsContent.appendChild(questionList);
        allQuestionsContainer.appendChild(questionsContent);
        
        // No questions message
        const noQuestionsMsg = document.createElement('div');
        noQuestionsMsg.textContent = 'No questions available. Load a quiz first.';
        noQuestionsMsg.style.padding = '10px';
        noQuestionsMsg.style.color = '#999';
        noQuestionsMsg.style.fontStyle = 'italic';
        noQuestionsMsg.style.fontSize = '0.85em';
        noQuestionsMsg.style.textAlign = 'center';
        questionList.appendChild(noQuestionsMsg);
        
        // Toggle function
        let isQuestionsExpanded = false;
        let expandedHeight = '400px';
        
        allQuestionsHeader.addEventListener('click', () => {
            isQuestionsExpanded = !isQuestionsExpanded;
            
            if (isQuestionsExpanded) {
                questionsContent.style.display = 'block';
                questionsContent.style.border = '1px solid #444';
                questionsContent.style.padding = '5px';
                questionsContent.style.transition = 'max-height 0.15s ease-out';
                void questionsContent.offsetHeight;
                arrowIcon.querySelector('svg').style.transform = 'rotate(180deg)';
                questionsContent.style.maxHeight = expandedHeight;
                questionsContent.style.overflow = 'visible';
                allQuestionsHeader.style.backgroundColor = '#3c3c3c';
            } else {
                arrowIcon.querySelector('svg').style.transform = 'rotate(0deg)';
                allQuestionsHeader.style.backgroundColor = '#2c2c2c';
                questionsContent.style.transition = 'none';
                questionsContent.style.maxHeight = '0';
                questionsContent.style.overflow = 'hidden';
                questionsContent.style.border = 'none';
                questionsContent.style.display = 'none';
                questionsContent.style.padding = '0';
            }
        });
        
        allQuestionsHeader.addEventListener('mouseover', () => {
            if (!isQuestionsExpanded) {
                allQuestionsHeader.style.backgroundColor = '#383838';
            }
        });
        
        allQuestionsHeader.addEventListener('mouseout', () => {
            if (!isQuestionsExpanded) {
                allQuestionsHeader.style.backgroundColor = '#2c2c2c';
            }
        });
        
        // Title label
        const gamePinTitle = document.createElement('span');
        gamePinTitle.textContent = 'Game PIN:';
        gamePinTitle.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        gamePinTitle.style.fontSize = '0.9em';
        gamePinTitle.style.color = 'white';
        gamePinContainer.appendChild(gamePinTitle);
        
        // PIN Box
        const gamePinBox = document.createElement('div');
        gamePinBox.style.display = 'inline-flex';
        gamePinBox.style.alignItems = 'center';
        gamePinBox.style.justifyContent = 'center';
        gamePinBox.style.width = 'fit-content';
        gamePinBox.style.minWidth = '80px';
        gamePinBox.style.maxWidth = '130px';
        gamePinBox.style.padding = '2px 6px';
        gamePinBox.style.backgroundColor = '#333';
        gamePinBox.style.border = '1px solid #444';
        gamePinBox.style.borderRadius = '3px';
        gamePinBox.style.cursor = 'default';
        gamePinBox.style.transition = 'all 0.2s ease';
        gamePinBox.style.whiteSpace = 'nowrap';
        gamePinBox.style.overflow = 'hidden';
        gamePinBox.style.textOverflow = 'ellipsis';
        
        // PIN Text
        const gamePinLabel = document.createElement('span');
        gamePinLabel.textContent = 'None';
        gamePinLabel.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
        gamePinLabel.style.fontSize = '0.9em';
        gamePinLabel.style.color = 'white';
        gamePinLabel.style.marginRight = '3px';
        gamePinLabel.style.flex = '1';
        gamePinLabel.style.textAlign = 'center';
        gamePinLabel.style.minWidth = '40px';
        gamePinLabel.style.display = 'inline-block';
        
        // Copy icon
        const copyIcon = document.createElement('span');
        copyIcon.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
        `;
        copyIcon.style.color = '#999';
        copyIcon.style.display = 'none';
        copyIcon.style.verticalAlign = 'middle';
        copyIcon.style.flexShrink = '0';
        copyIcon.style.lineHeight = '1';
        
        gamePinBox.appendChild(gamePinLabel);
        gamePinBox.appendChild(copyIcon);
        gamePinContainer.appendChild(gamePinBox);
        
        gamePinBox.addEventListener('mouseover', () => {
            if (gamePinBox.getAttribute('data-has-pin') === 'true') {
                gamePinBox.style.backgroundColor = '#444';
                copyIcon.style.color = '#03A9F4';
            }
        });
        
        gamePinBox.addEventListener('mouseout', () => {
            gamePinBox.style.backgroundColor = '#333';
            copyIcon.style.color = '#999';
        });
        
        gamePinBox.addEventListener('click', () => {
            const pin = gamePinBox.getAttribute('data-pin');
            if (pin) {
                navigator.clipboard.writeText(pin).then(() => {
                    const originalText = gamePinLabel.textContent;
                    gamePinLabel.textContent = 'Copied!';
                    copyIcon.style.color = '#4CAF50';
                    gamePinBox.style.backgroundColor = 'rgba(76, 175, 80, 0.2)';
                    
                    setTimeout(() => {
                        gamePinLabel.textContent = originalText;
                        copyIcon.style.color = '#999';
                        gamePinBox.style.backgroundColor = '#333';
                    }, 1000);
                });
            }
        });
        
        uiElement.appendChild(gamePinContainer);
        uiElement.appendChild(allQuestionsContainer);

        closeButton.addEventListener('click', () => {
            document.body.removeChild(uiElement);
            autoAnswer = false;
            showAnswers = false;
            scoreAnswerMode = false;
        });

        let isMinimized = false;
        minimizeButton.addEventListener('click', () => {
            isMinimized = !isMinimized;
            if (isMinimized) {
                headerText.style.display = 'none';
                header3.style.display = 'none';
                header4.style.display = 'none';
                inputContainer.style.display = 'none';
                questionsLabel.style.display = 'none';
                gamePinContainer.style.display = 'none';
                allQuestionsContainer.style.display = 'none';
                sliderContainer.style.display = 'none';
                answeringContainer.style.display = 'none';
                uiElement.style.height = '40px';
                uiElement.style.overflowY = 'hidden';
            } else {
                headerText.style.display = 'block';
                header3.style.display = 'block';
                header4.style.display = 'block';
                inputContainer.style.display = 'flex';
                questionsLabel.style.display = 'block';
                gamePinContainer.style.display = 'flex';
                allQuestionsContainer.style.display = 'flex';
                uiElement.style.height = 'auto';
                uiElement.style.maxHeight = '90vh';
                uiElement.style.overflowY = 'auto';
                sliderContainer.style.display = 'flex';
                answeringContainer.style.display = 'flex';
                
                setTimeout(() => {
                    if (uiElement.scrollHeight <= uiElement.clientHeight) {
                        uiElement.style.overflowY = 'hidden';
                    }
                }, 50);
            }
        });

        // Hide functionality
        let isHidden = false;
        hideButton.addEventListener('click', () => {
            isHidden = !isHidden;
            if (isHidden) {
                uiElement.style.opacity = '0';
                uiElement.style.pointerEvents = 'none';
                hideButton.style.backgroundColor = '#4CAF50';
            } else {
                uiElement.style.opacity = '1';
                uiElement.style.pointerEvents = 'auto';
                hideButton.style.backgroundColor = '#FF9800';
            }
        });

        // Hotkey: H for hide/show
        document.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'h') {
                hideButton.click();
            }
            // Hotkey: S for shutoff
            if (e.key.toLowerCase() === 's') {
                console.clear(); // Auto clear console on shutoff
                closeButton.click();
            }
        });

        let isDragging = false;
        let offsetX, offsetY;
        handle.addEventListener('mousedown', (e) => {
            isDragging = true;
            offsetX = e.clientX - uiElement.getBoundingClientRect().left;
            offsetY = e.clientY - uiElement.getBoundingClientRect().top;
        });

        document.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const x = e.clientX - offsetX;
                const y = e.clientY - offsetY;
                uiElement.style.left = x + 'px';
                uiElement.style.top = y + 'px';
            }
        });
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        document.addEventListener('touchend', () => {
            isDragging = false;
        });

        function searchPublicUUID(searchTerm) {
            const searchUrl = 'https://damp-leaf-16aa.johnwee.workers.dev/rest/kahoots/?query=' + encodeURIComponent(searchTerm);
            fetch(searchUrl)
              .then(response => response.json())
              .then(data => {
                  let results = (data.entities && data.entities.length > 0) ? data.entities : [];
                  dropdown.innerHTML = "";
                  if (Array.isArray(results) && results.length > 0) {
                      dropdown.appendChild(dropdownHeader);
                      results.forEach(entity => {
                          let card = entity.card || {};
                          let displayTitle = card.title || card.name || "No title";
                          let displayCover = card.cover || card.image || 'https://dummyimage.com/50x50/ccc/fff.png&text=No+Image';
                          let quizUUID = card.uuid || card.id || "";
                          const item = document.createElement('div');
                          item.style.display = 'flex';
                          item.style.alignItems = 'center';
                          item.style.padding = '8px';
                          item.style.cursor = 'pointer';
                          item.style.borderBottom = '1px solid #444';
                          item.addEventListener('mouseover', function() {
                              item.style.backgroundColor = '#444';
                          });
                          item.addEventListener('mouseout', function() {
                              item.style.backgroundColor = 'transparent';
                          });
                          
                          const img = document.createElement('img');
                          img.src = displayCover;
                          img.alt = displayTitle;
                          img.style.width = '40px';
                          img.style.height = '40px';
                          img.style.marginRight = '10px';
                          img.style.borderRadius = '5px';
                          img.style.objectFit = 'cover';
                          
                          const text = document.createElement('span');
                          text.textContent = displayTitle;
                          text.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
                          text.style.color = '#ffffff';
                          text.style.fontSize = '0.9em';
                          text.style.wordBreak = 'break-word';
                          text.style.flex = '1';
                          item.appendChild(img);
                          item.appendChild(text);
                          
                        item.addEventListener('click', async function() {
                            const quizUrl = 'https://damp-leaf-16aa.johnwee.workers.dev/api-proxy/' + encodeURIComponent(quizUUID);
                            try {
                                const res = await fetch(quizUrl);
                                if (!res.ok) throw new Error("Fetch failed");
                                const data = await res.json();
                            
                                if (item.classList.contains('expanded-item')) {
                                    return;
                                }
                                
                                item.classList.add('expanded-item');
                                const originalItemStyles = {
                                    display: item.style.display,
                                    alignItems: item.style.alignItems,
                                    padding: item.style.padding,
                                    cursor: item.style.cursor,
                                    borderBottom: item.style.borderBottom,
                                    backgroundColor: item.style.backgroundColor,
                                };
                                const originalContent = item.innerHTML;
                                
                                item.innerHTML = '';
                                
                                const headerContainer = document.createElement('div');
                                headerContainer.className = 'quiz-header-container';
                                headerContainer.style.display = 'flex';
                                headerContainer.style.alignItems = 'center';
                                headerContainer.style.width = '100%';
                                headerContainer.style.padding = '8px';
                                headerContainer.style.boxSizing = 'border-box';
                                headerContainer.style.cursor = 'pointer';
                                
                                const img = document.createElement('img');
                                img.src = displayCover;
                                img.alt = displayTitle;
                                img.style.width = '40px';
                                img.style.height = '40px';
                                img.style.marginRight = '10px';
                                img.style.borderRadius = '5px';
                                img.style.objectFit = 'cover';
                                headerContainer.appendChild(img);
                                
                                const text = document.createElement('span');
                                text.textContent = displayTitle;
                                text.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
                                text.style.color = '#ffffff';
                                text.style.fontSize = '0.9em';
                                text.style.wordBreak = 'break-word';
                                text.style.flex = '1';
                                headerContainer.appendChild(text);
                                
                                const contentContainer = document.createElement('div');
                                contentContainer.className = 'quiz-content-container';
                                contentContainer.style.width = '100%';
                                contentContainer.style.marginTop = '10px';
                                contentContainer.style.display = 'block';
                                
                                const questionCount = document.createElement('p');
                                questionCount.textContent = `Questions: ${data.questions?.length || 0}`;
                                questionCount.style.margin = '5px 0';
                                questionCount.style.fontSize = '0.85em';
                                questionCount.style.fontWeight = 'bold';
                                questionCount.style.color = '#ffffff';
                                questionCount.style.padding = '0 10px';
                                contentContainer.appendChild(questionCount);
                                
                                const selectButton = document.createElement('button');
                                selectButton.textContent = 'Select this quiz';
                                selectButton.className = 'select-quiz-button';
                                selectButton.style.display = 'block';
                                selectButton.style.marginTop = '8px';
                                selectButton.style.width = 'calc(100% - 20px)';
                                selectButton.style.margin = '8px 10px';
                                selectButton.style.padding = '8px 12px';
                                selectButton.style.cursor = 'pointer';
                                selectButton.style.color = '#ffffff';
                                selectButton.style.fontWeight = 'bold';
                                selectButton.style.backgroundColor = '#6c757d';
                                selectButton.style.border = 'none';
                                selectButton.style.borderRadius = '5px';
                                selectButton.style.fontSize = '0.9em';
                                selectButton.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
                                selectButton.style.fontFamily = '"Montserrat", "Helvetica Neue", Helvetica, Arial, sans-serif';
                                selectButton.style.transition = 'background-color 0.3s';

                                selectButton.addEventListener('mouseover', () => {
                                    selectButton.style.backgroundColor = '#5a6268';
                                });

                                selectButton.addEventListener('mouseout', () => {
                                    selectButton.style.backgroundColor = '#6c757d';
                                });

                                selectButton.addEventListener('click', (e) => {
                                    e.stopPropagation();
                                    inputBox.value = quizUUID;
                                    dropdown.style.display = 'none';
                                    dropdownCloseButton.style.display = 'none';
                                    handleInputChange();
                                });

                                contentContainer.appendChild(selectButton);
                                item.appendChild(headerContainer);
                                item.appendChild(contentContainer);
                                item.style.display = 'flex';
                                item.style.flexDirection = 'column';
                                item.style.alignItems = 'flex-start';
                                item.style.borderBottom = '1px solid #444';
                                
                            } catch (err) {
                                console.error("Preview fetch failed:", err);
                            }
                        });
                          
                        dropdown.appendChild(item);
                      });
                      dropdown.style.display = 'block';
                      dropdownCloseButton.style.display = 'inline-block';
                  } else {
                      dropdown.style.display = 'none';
                      dropdownCloseButton.style.display = 'none';
                  }
              })
              .catch(err => {
                  console.error("Fallback search error:", err);
                  dropdown.style.display = 'none';
                  dropdownCloseButton.style.display = 'none';
              });
        }

        function handleInputChange() {
            var rawInput = inputBox.value;
            var quizID = sanitizeInput(rawInput);
            const url = 'https://damp-leaf-16aa.johnwee.workers.dev/api-proxy/' + encodeURIComponent(quizID);
            if (quizID !== "") {
                fetch(url)
                    .then(response => {
                        if (!response.ok) throw new Error('Direct lookup failed');
                        return response.json();
                    })
                    .then(data => {
                        inputBox.style.backgroundColor = 'green';
                        dropdown.style.display = 'none';
                        dropdownCloseButton.style.display = 'none';
                        questions = parseQuestions(data.questions);
                        info.numQuestions = questions.length;
                        lastValidQuizID = quizID;
                        
                        updateQuestionsList(data.questions);
                    })
                    .catch(error => {
                        console.error("Direct lookup error:", error);
                        inputBox.style.backgroundColor = 'red';
                        info.numQuestions = 0;
                        searchPublicUUID(quizID);
                    });
            } else {
                inputBox.style.backgroundColor = '#333333';
                info.numQuestions = 0;
            }
        }

        document.body.appendChild(uiElement);
        
        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                if (!isMinimized && entry.target === uiElement) {
                    if (uiElement.scrollHeight > uiElement.clientHeight) {
                        uiElement.style.overflowY = 'auto';
                    } else {
                        uiElement.style.overflowY = 'hidden';
                    }
                }
            }
        });
        resizeObserver.observe(uiElement);

        function parseQuestions(questionsJson){
            let questions = [];
            questionsJson.forEach(function (question){
                let q = {type: question.type, time: question.time};
                if (['quiz', 'multiple_select_quiz'].includes(question.type)){
                    var i = 0;
                    q.answers = [];
                    q.incorrectAnswers = [];
                    question.choices.forEach(function(choice){
                        if (choice.correct) {
                            q.answers.push(i);
                        } else {
                            q.incorrectAnswers.push(i);
                        }
                        i++;
                    });
                }
                if (question.type == 'open_ended') {
                    q.answers = [];
                    question.choices.forEach(function(choice){
                        q.answers.push(choice.answer);
                    });
                }
                questions.push(q);
            });
            return questions;
        }

        function onQuestionStart(){
            var question = questions[info.questionNum];
            if (showAnswers){
                highlightAnswers(question);
            }
            if (autoAnswer){
                answer(question, (question.time - question.time / (500/(PPT-500))));
            }
            if (scoreAnswerMode){
                scoreAnswer(question, (question.time - question.time / (500/(PPT-500))));
            }
        }

        function highlightAnswers(question){
            question.answers.forEach(function (answer) {
                setTimeout(function() {
                    const answerButton = FindByAttributeValue("data-functional-selector", 'answer-' + answer, "button");
                    if (answerButton) answerButton.style.backgroundColor = 'rgb(0, 255, 0)';
                }, 0);
            });
            question.incorrectAnswers.forEach(function (answer) {
                setTimeout(function() {
                    const answerButton = FindByAttributeValue("data-functional-selector", 'answer-' + answer, "button");
                    if (answerButton) answerButton.style.backgroundColor = 'rgb(255, 0, 0)';
                }, 0);
            });
        }

        function answer(question, time) {
            Answered_PPT = PPT;
            var delay = (question.type == 'multiple_select_quiz') ? 60 : 0;
            setTimeout(function() {
                if (question.type == 'quiz') {
                    const key = (+question.answers[0] + 1).toString();
                    const event = new KeyboardEvent('keydown', { key: key });
                    window.dispatchEvent(event);
                }
                if (question.type == 'multiple_select_quiz') {
                    question.answers.forEach(function(answer) {
                        setTimeout(function() {
                            const key = (+answer + 1).toString();
                            const event = new KeyboardEvent('keydown', { key: key });
                            window.dispatchEvent(event);
                        }, 0);
                    });
                    setTimeout(function() {
                        const submitButton = FindByAttributeValue("data-functional-selector", 'multi-select-submit-button', "button");
                        if (submitButton) submitButton.click();
                    }, 0);
                }
            }, time - delay);
        }

        // NEW: Score Answer Mode
        function scoreAnswer(question, time) {
            var delay = (question.type == 'multiple_select_quiz') ? 60 : 0;
            setTimeout(function() {
                // Get current score increment element
                const incrementElement = FindByAttributeValue("data-functional-selector", "score-increment", "span");
                if (incrementElement) {
                    const scoreText = incrementElement.textContent;
                    const scoreMatch = scoreText.match(/\d+/);
                    if (scoreMatch) {
                        const score = parseInt(scoreMatch[0]);
                        const lastDigit = score % 10; // Get last digit
                        const answerIndex = lastDigit % question.answers.length; // Map digit to answer
                        
                        if (question.type == 'quiz') {
                            const key = (answerIndex + 1).toString();
                            const event = new KeyboardEvent('keydown', { key: key });
                            window.dispatchEvent(event);
                        }
                    }
                }
            }, time - delay);
        }

        setInterval(function () {
            var textElement = FindByAttributeValue("data-functional-selector", "question-index-counter", "div");
            if (textElement){
                info.questionNum = +textElement.textContent - 1;
            }
            if (FindByAttributeValue("data-functional-selector", 'answer-0', "button") && info.lastAnsweredQuestion != info.questionNum) {
                info.lastAnsweredQuestion = info.questionNum;
                onQuestionStart();
            }
            if (autoAnswer || scoreAnswerMode){
                if (info.ILSetQuestion != info.questionNum){
                    var ppt = Answered_PPT;
                    if (ppt > 987) ppt = 1000;
                    var incrementElement = FindByAttributeValue("data-functional-selector", "score-increment", "span");
                    if (incrementElement){
                        info.ILSetQuestion = info.questionNum;
                        var increment = +incrementElement.textContent.split(" ")[1];
                        if (increment != 0){
                            inputLag += (ppt - increment) * 15;
                            if (inputLag < 0) {
                                inputLag -= (ppt - increment) * 15;
                                inputLag += (ppt - increment/2) * 15;
                            }
                            inputLag = Math.round(inputLag);
                        }
                    }
                }
            }
            questionsLabel.textContent = 'Question ' + (info.questionNum + 1) + ' / ' + (info.numQuestions > 0 ? info.numQuestions : '?');
        }, 1);
    }

    // Show password prompt on load
    showPasswordPrompt();
})();
